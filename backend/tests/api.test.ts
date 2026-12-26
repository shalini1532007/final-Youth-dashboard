import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from '../src/app.ts';
import { openDatabase } from '../src/db.ts';
import { seedDatabase } from '../src/seed.ts';

let server: Server;
let baseUrl: string;

before(async () => {
  const db = openDatabase(':memory:');
  seedDatabase(db);
  const app = createApp(db);
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

async function loginAs(username: string, password: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  assert.equal(res.status, 200);
  const cookie = res.headers.get('set-cookie');
  assert.ok(cookie, 'Expected session cookie');
  return cookie.split(';')[0];
}

describe('Youth Leadership of the Centre API', () => {
  it('allows public anonymous submission without login and keeps it pending', async () => {
    const res = await fetch(`${baseUrl}/api/public/thriving-centre-demo/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contributor_category: 'Student',
        submission_type: 'idea',
        title: 'Outdoor chess tables',
        body: 'Two weatherproof chess tables in the courtyard would be great.',
        is_anonymous: true,
        optional_contact_note: 'should-be-stripped@example.com',
      }),
    });
    assert.equal(res.status, 201);
    const data = (await res.json()) as { moderation_status: string; is_anonymous: boolean; id: string };
    assert.equal(data.moderation_status, 'pending');
    assert.equal(data.is_anonymous, true);

    // Must not appear in public ideas before moderation
    const ideasRes = await fetch(`${baseUrl}/api/public/thriving-centre-demo/ideas`);
    const ideasData = (await ideasRes.json()) as { ideas: Array<{ title: string }> };
    assert.equal(ideasData.ideas.some((i) => i.title === 'Outdoor chess tables'), false);
  });

  it('rejects invalid or empty public submissions', async () => {
    const res = await fetch(`${baseUrl}/api/public/thriving-centre-demo/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contributor_category: 'Student',
        submission_type: 'idea',
        title: 'Hi',
        body: 'Short',
        is_anonymous: true,
      }),
    });
    assert.equal(res.status, 400);
  });

  it('blocks unauthenticated and youth_leader access to staff moderation queue', async () => {
    const pubRes = await fetch(`${baseUrl}/api/admin/submissions`);
    assert.equal(pubRes.status, 401);

    const youthCookie = await loginAs('youth.demo', 'YouthDemo2026!');
    const youthRes = await fetch(`${baseUrl}/api/admin/submissions`, {
      headers: { Cookie: youthCookie },
    });
    assert.equal(youthRes.status, 403);
  });

  it('never exposes internal notes, rejected submissions, or confidential meeting notes publicly', async () => {
    const ideasRes = await fetch(`${baseUrl}/api/public/thriving-centre-demo/ideas`);
    const ideasText = await ideasRes.text();
    assert.equal(ideasText.includes('INTERNAL ONLY'), false);
    assert.equal(ideasText.includes('Personal complaint naming an individual'), false);
    assert.equal(ideasText.includes('Confirm non-toxic washable paint'), false);

    const govRes = await fetch(`${baseUrl}/api/public/thriving-centre-demo/governance`);
    const govText = await govRes.text();
    assert.equal(govText.includes('CONFIDENTIAL STAFF NOTE'), false);
  });

  it('allows staff to moderate, enforce 5 stages, and require completion_update for Done', async () => {
    const staffCookie = await loginAs('staff.demo', 'StaffDemo2026!');
    const modRes = await fetch(`${baseUrl}/api/admin/submissions/sub-pending-1/moderate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: staffCookie },
      body: JSON.stringify({
        action: 'approve',
        internal_moderation_note: 'Approved in test',
        responsibility_label: 'Music & Arts Team',
      }),
    });
    assert.equal(modRes.status, 200);
    const modData = (await modRes.json()) as { idea_id: string };
    assert.ok(modData.idea_id);

    // Attempting Done without completion_update must fail
    const badDone = await fetch(`${baseUrl}/api/admin/ideas/${modData.idea_id}/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: staffCookie },
      body: JSON.stringify({
        to_stage: 'Done',
        note: 'Trying to mark done early',
      }),
    });
    assert.equal(badDone.status, 400);

    // Succeeds with completion_update
    const goodDone = await fetch(`${baseUrl}/api/admin/ideas/${modData.idea_id}/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: staffCookie },
      body: JSON.stringify({
        to_stage: 'Done',
        note: 'Completed jam circle setup',
        completion_update: 'First Saturday acoustic jam circle ran with 14 participants.',
      }),
    });
    assert.equal(goodDone.status, 200);
  });

  it('enforces duplicate-vote prevention per anonymous browser token', async () => {
    const first = await fetch(`${baseUrl}/api/public/thriving-centre-demo/ideas/idea-2/vote`, {
      method: 'POST',
    });
    assert.equal(first.status, 201);
    const cookie = first.headers.get('set-cookie')?.split(';')[0];
    assert.ok(cookie);

    const second = await fetch(`${baseUrl}/api/public/thriving-centre-demo/ideas/idea-2/vote`, {
      method: 'POST',
      headers: { Cookie: cookie },
    });
    assert.equal(second.status, 409);
  });

  it('enforces multi-centre isolation for staff users', async () => {
    const northCookie = await loginAs('north.staff', 'NorthStaff2026!');
    const res = await fetch(`${baseUrl}/api/admin/submissions`, {
      headers: { Cookie: northCookie },
    });
    assert.equal(res.status, 200);
    const data = (await res.json()) as { submissions: unknown[] };
    assert.equal(data.submissions.length, 0);
  });

  it('allows staff to add ideas directly to the public tracker board while blocking youth_leader', async () => {
    const youthCookie = await loginAs('youth.demo', 'YouthDemo2026!');
    const denied = await fetch(`${baseUrl}/api/admin/ideas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: youthCookie },
      body: JSON.stringify({
        title: 'Youth draft idea',
        summary: 'Should not bypass staff endpoint.',
      }),
    });
    assert.equal(denied.status, 403);

    const staffCookie = await loginAs('staff.demo', 'StaffDemo2026!');
    const created = await fetch(`${baseUrl}/api/admin/ideas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: staffCookie },
      body: JSON.stringify({
        title: 'Monthly feedback circle',
        summary: 'Open 30-minute circle every last Friday for student and community feedback.',
        submission_type: 'feedback',
        responsibility_label: 'Centre Facilitation Team',
      }),
    });
    assert.equal(created.status, 201);

    const pub = await fetch(`${baseUrl}/api/public/thriving-centre-demo/ideas`);
    const pubData = (await pub.json()) as {
      ideas: Array<{ title: string; source_role: string }>;
    };
    const match = pubData.ideas.find((i) => i.title === 'Monthly feedback circle');
    assert.ok(match);
    assert.equal(match.source_role, 'staff');
  });

  it('exposes public submission status without leaking internal moderation notes', async () => {
    const res = await fetch(`${baseUrl}/api/public/thriving-centre-demo/submissions/sub-rejected-1/status`);
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.equal(text.includes('INTERNAL ONLY'), false);
    assert.equal(text.includes('Private complaint removed'), false);
    const data = JSON.parse(text) as { submission: { moderation_status: string } };
    assert.equal(data.submission.moderation_status, 'rejected');
  });

  it('completes student submit -> staff ACCEPT (to Approved) and REJECT workflow with student status update', async () => {
    const staffCookie = await loginAs('staff.demo', 'StaffDemo2026!');

    // Student submits idea A (to be accepted)
    const subARes = await fetch(`${baseUrl}/api/public/thriving-centre-demo/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contributor_category: 'Student',
        submission_type: 'idea',
        title: 'Solar phone charging bench',
        body: 'Add a small solar charging station at the courtyard bench for students.',
        is_anonymous: true,
      }),
    });
    assert.equal(subARes.status, 201);
    const subA = (await subARes.json()) as { id: string };

    // Staff accepts idea A directly into Approved stage
    const acceptRes = await fetch(`${baseUrl}/api/admin/submissions/${subA.id}/moderate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: staffCookie },
      body: JSON.stringify({ action: 'approve', initial_stage: 'Approved' }),
    });
    assert.equal(acceptRes.status, 200);

    // Public tracker now shows it in Approved stage
    const ideasRes = await fetch(`${baseUrl}/api/public/thriving-centre-demo/ideas`);
    const ideasData = (await ideasRes.json()) as {
      ideas: Array<{ title: string; stage: string }>;
    };
    const acceptedIdea = ideasData.ideas.find((i) => i.title === 'Solar phone charging bench');
    assert.ok(acceptedIdea);
    assert.equal(acceptedIdea.stage, 'Approved');

    // Student sees Accepted status
    const statusARes = await fetch(`${baseUrl}/api/public/thriving-centre-demo/submissions/${subA.id}/status`);
    const statusA = (await statusARes.json()) as { submission: { moderation_status: string } };
    assert.equal(statusA.submission.moderation_status, 'approved');

    // Student submits idea B (to be rejected)
    const subBRes = await fetch(`${baseUrl}/api/public/thriving-centre-demo/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contributor_category: 'Local Community Member',
        submission_type: 'idea',
        title: 'Unsuitable test proposal',
        body: 'This proposal is submitted to test staff rejection workflow.',
        is_anonymous: true,
      }),
    });
    assert.equal(subBRes.status, 201);
    const subB = (await subBRes.json()) as { id: string };

    const rejectRes = await fetch(`${baseUrl}/api/admin/submissions/${subB.id}/moderate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: staffCookie },
      body: JSON.stringify({ action: 'reject' }),
    });
    assert.equal(rejectRes.status, 200);

    // Rejected idea must NOT appear on public tracker
    const ideasAfterReject = await fetch(`${baseUrl}/api/public/thriving-centre-demo/ideas`);
    const ideasAfterData = (await ideasAfterReject.json()) as { ideas: Array<{ title: string }> };
    assert.equal(
      ideasAfterData.ideas.some((i) => i.title === 'Unsuitable test proposal'),
      false
    );

    // Student sees Rejected status
    const statusBRes = await fetch(`${baseUrl}/api/public/thriving-centre-demo/submissions/${subB.id}/status`);
    const statusB = (await statusBRes.json()) as { submission: { moderation_status: string } };
    assert.equal(statusB.submission.moderation_status, 'rejected');
  });

  it('returns schedule activities, events, clubs, peer learning, and shared-responsibility rota from shared records', async () => {
    const res = await fetch(`${baseUrl}/api/public/thriving-centre-demo/space`);
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      activities: Array<{ title: string; kind: string; schedule_text: string; location: string; facilitator_team: string }>;
      rota: Array<{ task_title: string; area: string; schedule_label: string; assigned_team: string; status: string }>;
      spaceImprovements: Array<{ title: string; stage: string }>;
    };

    assert.ok(data.activities.some((a) => a.kind === 'club'));
    assert.ok(data.activities.some((a) => a.kind === 'event'));
    assert.ok(data.activities.some((a) => a.kind === 'peer_learning'));
    assert.ok(data.rota.length >= 1);
    for (const duty of data.rota) {
      assert.ok(duty.task_title.length > 0);
      assert.ok(duty.area.length > 0);
      assert.ok(duty.schedule_label.length > 0);
      assert.ok(duty.assigned_team.length > 0);
    }
    assert.ok(data.spaceImprovements.length >= 1);
  });

  it('TS5356 & TS5357: supports meetings CRUD, confidential isolation, and youth-leader + staff charter versioning', async () => {
    const youthCookie = await loginAs('youth.demo', 'YouthDemo2026!');
    const staffCookie = await loginAs('staff.demo', 'StaffDemo2026!');

    // Youth leader cannot set confidential notes on a meeting
    const forbiddenConf = await fetch(`${baseUrl}/api/workspace/meetings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: youthCookie },
      body: JSON.stringify({
        title: 'Blocked Confidential Attempt',
        meeting_date: '2027-02-01',
        agenda: '1. Agenda item',
        confidential_notes: 'Should fail for youth leader',
      }),
    });
    assert.equal(forbiddenConf.status, 403);

    // Youth leader creates & edits permitted meeting
    const createMeet = await fetch(`${baseUrl}/api/workspace/meetings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: youthCookie },
      body: JSON.stringify({
        title: 'January Activity Planning Session',
        meeting_date: '2027-01-25',
        meeting_type: 'Activity Planning',
        agenda: '1. Plan winter clubs',
        discussion_summary: 'Discussed chess and music slots.',
        decisions: 'Agreed to gather feedback.',
        comments: 'All teams represented.',
      }),
    });
    assert.equal(createMeet.status, 201);
    const meetData = (await createMeet.json()) as { id: string; is_published: boolean };
    assert.equal(meetData.is_published, false);

    const editMeet = await fetch(`${baseUrl}/api/workspace/meetings/${meetData.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: youthCookie },
      body: JSON.stringify({ decisions: 'Updated: Agreed to run two pilot clubs.' }),
    });
    assert.equal(editMeet.status, 200);

    // Youth leader workspace must never receive confidential_notes
    const youthWs = await fetch(`${baseUrl}/api/workspace/overview`, {
      headers: { Cookie: youthCookie },
    });
    const youthWsText = await youthWs.text();
    assert.equal(youthWsText.includes('CONFIDENTIAL STAFF NOTE'), false);

    // Youth leader can update the Youth Space Charter, preserving version history
    const charterUp = await fetch(`${baseUrl}/api/workspace/charter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: youthCookie },
      body: JSON.stringify({
        title: 'Our Youth Space Charter (v2)',
        values: ['Respect', 'Inclusion', 'Safety', 'Cleanliness', 'Shared responsibility', 'Equal participation', "Listening to everyone's ideas"],
        body: 'Updated together by the Youth Leadership Group and Centre Staff.',
      }),
    });
    assert.equal(charterUp.status, 201);
    const charterRes = (await charterUp.json()) as { version_number: number };
    assert.equal(charterRes.version_number, 2);

    const govRes = await fetch(`${baseUrl}/api/public/thriving-centre-demo/governance`);
    const govData = (await govRes.json()) as {
      charter: { version_number: number };
      charterHistory: Array<{ version_number: number }>;
    };
    assert.equal(govData.charter.version_number, 2);
    assert.ok(govData.charterHistory.length >= 2);

    // Staff publishes the youth-leader meeting to noticeboard
    const pubMeet = await fetch(`${baseUrl}/api/admin/meetings/${meetData.id}/publish`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: staffCookie },
      body: JSON.stringify({ is_published: true }),
    });
    assert.equal(pubMeet.status, 200);
  });

  it('TS5358 & TS5359: enforces space-change permissions, staff admin CRUD, and noticeboard publishing rules', async () => {
    const youthCookie = await loginAs('youth.demo', 'YouthDemo2026!');
    const staffCookie = await loginAs('staff.demo', 'StaffDemo2026!');

    // Youth leader submits space-change proposal (starts Suggested; must NOT be in noticeboard approved/completed)
    const propRes = await fetch(`${baseUrl}/api/workspace/space-proposals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: youthCookie },
      body: JSON.stringify({
        title: 'Board games storage shelf',
        summary: 'Install a labelled wooden shelf for chess and carrom boards near the lounge.',
        space_category: 'Games and recreation areas',
        reason: 'Games boxes are stacked on a spare table.',
        expected_benefit: 'Frees up table space and keeps pieces organised.',
        before_description: 'Stacked game boxes on a corner table.',
        after_description: 'Labelled 3-tier games shelf against the side wall.',
      }),
    });
    assert.equal(propRes.status, 201);
    const prop = (await propRes.json()) as { id: string; stage: string };
    assert.equal(prop.stage, 'Suggested');

    const nbBefore = await (await fetch(`${baseUrl}/api/public/thriving-centre-demo/noticeboard`)).text();
    assert.equal(nbBefore.includes('Board games storage shelf'), false);

    // Youth leader cannot approve or mark Done
    const youthApprove = await fetch(`${baseUrl}/api/workspace/space-proposals/${prop.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: youthCookie },
      body: JSON.stringify({ stage: 'Approved' }),
    });
    assert.equal(youthApprove.status, 403);

    // Staff approves proposal -> appears on Noticeboard approvedSuggestions
    const staffApprove = await fetch(`${baseUrl}/api/workspace/space-proposals/${prop.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: staffCookie },
      body: JSON.stringify({ stage: 'Approved', decision_note: 'Approved by facilities & staff.' }),
    });
    assert.equal(staffApprove.status, 200);

    const nbAfter = await (await fetch(`${baseUrl}/api/public/thriving-centre-demo/noticeboard`)).text();
    assert.equal(nbAfter.includes('Board games storage shelf'), true);

    // Staff creates, edits, marks completed, and deletes an activity; youth leader is blocked from deleting
    const actRes = await fetch(`${baseUrl}/api/workspace/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: staffCookie },
      body: JSON.stringify({
        title: 'Conversation & Tea Club',
        kind: 'club',
        description: 'Weekly peer conversation circle in multiple languages.',
        schedule_text: 'Fridays 5:00 PM',
        location: 'Lounge',
        facilitator_team: 'Welcome Team',
      }),
    });
    assert.equal(actRes.status, 201);
    const act = (await actRes.json()) as { id: string };

    const youthDelete = await fetch(`${baseUrl}/api/admin/activities/${act.id}`, {
      method: 'DELETE',
      headers: { Cookie: youthCookie },
    });
    assert.equal(youthDelete.status, 403);

    const staffComplete = await fetch(`${baseUrl}/api/admin/activities/${act.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: staffCookie },
      body: JSON.stringify({ is_completed: true }),
    });
    assert.equal(staffComplete.status, 200);

    const staffDelete = await fetch(`${baseUrl}/api/admin/activities/${act.id}`, {
      method: 'DELETE',
      headers: { Cookie: staffCookie },
    });
    assert.equal(staffDelete.status, 200);
  });

  it('TS5360: calculates dynamic noticeboard summary counts and clean zero-denominator empty state', async () => {
    const nbRes = await fetch(`${baseUrl}/api/public/thriving-centre-demo/noticeboard`);
    assert.equal(nbRes.status, 200);
    const nb = (await nbRes.json()) as {
      summary: {
        total_ideas_received: number;
        total_tracked_ideas: number;
        completion_rate_percent: number | null;
        total_votes: number;
        participation_by_age_group: Array<{ age_group: string; count: number | string }>;
      };
    };
    assert.ok(nb.summary.total_ideas_received > 0);
    assert.ok(nb.summary.total_votes > 0);
    assert.equal(typeof nb.summary.completion_rate_percent, 'number');
    assert.ok(nb.summary.participation_by_age_group.length === 4);

    // Empty centre (north-hub-demo) must return null completion_rate_percent rather than 0% or NaN
    const emptyNbRes = await fetch(`${baseUrl}/api/public/north-hub-demo/noticeboard`);
    assert.equal(emptyNbRes.status, 200);
    const emptyNb = (await emptyNbRes.json()) as {
      summary: { total_tracked_ideas: number; completion_rate_percent: number | null };
    };
    assert.equal(emptyNb.summary.total_tracked_ideas, 0);
    assert.equal(emptyNb.summary.completion_rate_percent, null);
  });
});
