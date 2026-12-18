# MCP Connection & Integration Document

## Youth Leadership of the Centre --- Dream a Dream Thriving Centres

**Document:** MCP Connection Guide\
**Version:** 1.0\
**Status:** Proposed technical design\
**Purpose:** Define how a Model Context Protocol (MCP) server may
securely connect approved AI assistants or MCP-compatible clients to the
Youth Leadership of the Centre application.

------------------------------------------------------------------------

## 1. Purpose and scope

This document describes a proposed MCP integration for the Youth
Leadership of the Centre platform.

The platform already has its own web application, backend and persistent
database. MCP is an optional integration layer that can let an
authorised MCP-compatible client access selected platform functions
through clearly defined tools and resources.

**MCP is not the database, web application, authentication system or
hosting provider.** It is a standardised interface between an MCP client
and an MCP server. The application backend remains responsible for
business rules, access control, moderation, data validation and database
operations.

This document is an implementation blueprint. It does not represent an
active connection, deployed server, issued credentials or configured MCP
endpoint.

### 1.1 Intended outcomes

-   Provide a controlled interface to selected centre information and
    workflows.
-   Help authorised staff retrieve summaries and prepare reports.
-   Help authorised staff manage approved administrative workflows where
    permitted.
-   Keep anonymous contributors anonymous.
-   Prevent AI tools from bypassing moderation, permissions or
    safeguarding rules.
-   Keep centre data separated by centre and user role.

### 1.2 Out of scope

-   Giving an AI assistant unrestricted database access.
-   Exposing anonymous submitters' identities or attempting to infer
    them.
-   Publishing unmoderated submissions.
-   Allowing AI to make safeguarding decisions or automatically approve
    public content.
-   Replacing the platform's normal staff and youth-leader interface.
-   Giving public QR-page visitors access to MCP tools.

------------------------------------------------------------------------

## 2. Proposed architecture

``` text
 Authorised Staff / Youth Leader
              |
              v
      MCP-compatible Client
              |
       Authenticated MCP
          connection
              |
              v
       Youth Centre MCP Server
       - Tool definitions
       - Resource definitions
       - Input validation
       - Role and centre checks
       - Audit logging
              |
              v
       Application Backend API
       - Business rules
       - Moderation workflow
       - Voting rules
       - Permission checks
              |
              v
       Persistent Application Database
```

The public QR submission page is a separate application route. It should
submit through the normal application API and must not expose the MCP
server or administrative tools.

### 2.1 Recommended separation

  -----------------------------------------------------------------------
  Layer                               Responsibility
  ----------------------------------- -----------------------------------
  Public web app                      QR entry, idea submissions,
                                      feedback and voting

  Staff/youth-leader web app          Sign-in, moderation, governance and
                                      centre management

  Application backend                 Business rules, validation,
                                      authorisation and workflows

  Database                            Persistent records and centre-level
                                      data separation

  MCP server                          Controlled tools and resources for
                                      approved MCP clients

  MCP client                          The authorised assistant or
                                      application connecting to the MCP
                                      server
  -----------------------------------------------------------------------

### 2.2 Recommended connection pattern

Use a remote MCP server over a secure transport supported by the
selected MCP client and server implementation. For a deployed multi-user
service, use an authenticated remote connection, commonly Streamable
HTTP where supported by the chosen SDK and client.

For local development, a developer may run an MCP server using a local
process transport such as stdio. Local development credentials and test
data must never be reused in production.

------------------------------------------------------------------------

## 3. Users, identity and permissions

MCP access must use the identity of the person or service connecting to
it. The MCP server must not trust a role, centre identifier or
permission supplied only as an ordinary tool argument.

### 3.1 Suggested roles

  -----------------------------------------------------------------------
  Role                                Permitted MCP access
  ----------------------------------- -----------------------------------
  Staff administrator                 Approved centre administration,
                                      moderation, reporting and
                                      management tools

  Youth leader                        Limited meeting, action, activity
                                      and approved idea-tracking tools

  Read-only authorised viewer         Approved summaries and public
                                      centre information only

  Public QR visitor                   No MCP access
  -----------------------------------------------------------------------

### 3.2 Authorisation requirements

-   Authenticate the connecting user or service.
-   Resolve their role and centre permissions on the server.
-   Check authorisation for every tool call and resource read.
-   Enforce centre-level data isolation on every request.
-   Apply least-privilege access.
-   Never rely on hidden frontend controls as the security boundary.
-   Record sensitive administrative actions in an audit log.
-   Re-check permissions when a role or account is changed or revoked.

Youth leaders should only receive tools needed for their assigned
responsibilities. Staff-only moderation and safeguarding records must
remain unavailable to youth leaders unless an explicitly approved policy
grants access.

------------------------------------------------------------------------

## 4. Proposed MCP tools

Expose a small set of task-focused tools. Do not expose arbitrary SQL,
unrestricted database queries, filesystem access or a generic backend
proxy.

### 4.1 Read-only tools

  ----------------------------------------------------------------------------------
  Tool name                          Purpose                 Access
  ---------------------------------- ----------------------- -----------------------
  `get_centre_summary`               Retrieve approved       Staff, youth leader,
                                     aggregate centre        authorised viewer
                                     metrics                 

  `list_approved_ideas`              List ideas cleared for  Staff, youth leader
                                     public or               
                                     role-appropriate        
                                     viewing                 

  `get_idea_progress`                Retrieve the status     Staff, youth leader
                                     history of an idea      

  `list_upcoming_activities`         Retrieve published      Staff, youth leader,
                                     activities and events   authorised viewer

  `get_club_schedule`                Retrieve clubs and      Staff, youth leader
                                     peer-learning schedules 

  `get_noticeboard`                  Retrieve currently      Staff, youth leader,
                                     approved noticeboard    authorised viewer
                                     content                 

  `get_meeting_summary`              Retrieve meeting        Staff, youth leader
                                     records the caller is   
                                     allowed to view         

  `get_monthly_youth_voice_report`   Retrieve an aggregate   Staff; youth leader if
                                     monthly report          approved
  ----------------------------------------------------------------------------------

### 4.2 Staff-only workflow tools

  ---------------------------------------------------------------------------------------------
  Tool name                            Purpose                          Safety control
  ------------------------------------ -------------------------------- -----------------------
  `list_pending_submissions`           List items awaiting moderation   Staff only; restricted
                                                                        fields

  `review_submission`                  Record                           Staff only; require
                                       approve/reject/request-changes   explicit decision and
                                       decision                         audit entry

  `update_idea_stage`                  Move an idea through the defined Staff only, or
                                       workflow                         delegated role if
                                                                        policy allows

  `add_idea_progress_comment`          Add an authorised progress       Role check and content
                                       update                           validation

  `assign_idea_responsibility`         Assign a role or team to an idea Staff only or delegated
                                                                        role

  `create_noticeboard_announcement`    Draft an announcement            Staff only; draft by
                                                                        default

  `publish_noticeboard_announcement`   Publish an approved announcement Staff only; explicit
                                                                        confirmation

  `manage_activity`                    Create or update an activity or  Staff only or delegated
                                       event                            role

  `manage_club`                        Create or update a club or       Staff only or delegated
                                       peer-learning session            role

  `manage_responsibility_rota`         Create or update shared tasks    Staff only or delegated
                                                                        role

  `record_meeting_decision`            Record an agreed meeting         Role check and audit
                                       decision and follow-up action    entry

  `update_youth_space_charter`         Create a proposed charter        Staff; publish only
                                       revision                         after the agreed
                                                                        co-creation process
  ---------------------------------------------------------------------------------------------

Tool availability should be filtered by role where supported, but the
server must still enforce permissions internally.

### 4.3 Tool design rules

Each tool should: - Have one clear purpose. - Use a strict, documented
input schema. - Validate lengths, types, allowed values and referenced
record IDs. - Apply the caller's centre scope automatically. - Return
only fields the caller is allowed to see. - Return structured success or
error information. - Avoid returning unnecessary personal or sensitive
information. - Be safe to retry where possible; use idempotency keys for
operations that could otherwise create duplicates. - Require explicit
confirmation for consequential actions such as publishing or rejecting
content.

------------------------------------------------------------------------

## 5. Proposed MCP resources

Resources provide read-oriented context to an MCP client. Only publish
data appropriate to the caller's role.

Example resource URI patterns:

  ---------------------------------------------------------------------------------------------
  Resource URI                                              Description
  --------------------------------------------------------- -----------------------------------
  `centre://{centre_id}/public/noticeboard`                 Approved public announcements

  `centre://{centre_id}/public/activities`                  Published activities and events

  `centre://{centre_id}/public/approved-ideas`              Approved ideas and permitted
                                                            progress

  `centre://{centre_id}/reports/monthly/{yyyy-mm}`          Aggregate monthly youth voice
                                                            report

  `centre://{centre_id}/governance/charter`                 Published Youth Space Charter

  `centre://{centre_id}/governance/meetings/{meeting_id}`   Meeting record, subject to role
                                                            permissions
  ---------------------------------------------------------------------------------------------

These are proposed URI patterns, not live endpoints. The server must
resolve the caller's access before returning a resource. Do not create a
resource for raw anonymous submissions or private moderation notes that
are accessible to general clients.

------------------------------------------------------------------------

## 6. Anonymous submissions and contributor categories

The public contribution form asks the contributor to select one of two
self-declared categories:

1.  Student
2.  Local Community Member

The contributor may submit anonymously. The selected category is used
only for aggregate reporting and moderation context.

### 6.1 Data rules

For an anonymous submission, the application may store: - Centre ID. -
Submission type. - Self-selected contributor category. - Submission
content. - Submission timestamp. - Anonymous flag. - Moderation status
and necessary moderation metadata.

Do not require or collect a name, phone number, email address, student
ID or other direct identifier for anonymous participation.

The MCP server must: - Never expose an anonymous submitter's identity
because the system should not collect it. - Never attempt to infer
identity using IP address, device fingerprint or behavioural analysis. -
Avoid exposing raw anonymous submission text to general-purpose
reporting tools. - Return aggregate category counts where the caller is
authorised. - Suppress small-group breakdowns that could make a
contribution identifiable. - Keep internal moderation notes restricted
to authorised staff. - Make clear that Student and Local Community
Member are self-selected categories, not verified identities.

### 6.2 Example aggregate response

``` json
{
  "centre_id": "sample-centre",
  "period": "2026-12",
  "submission_counts": {
    "student": 18,
    "local_community_member": 7,
    "total": 25
  },
  "identity_verified": false
}
```

This is illustrative sample data only.

------------------------------------------------------------------------

## 7. Voting and duplicate-vote prevention

Voting must follow the platform's privacy requirements.

-   Do not require names, phone numbers or student IDs solely to vote.
-   Use a documented privacy-conscious approach, such as a short-lived,
    signed participation token or another proportionate mechanism
    appropriate to the deployment.
-   Store only the minimum data needed to enforce the poll's voting
    rule.
-   Do not use covert device fingerprinting.
-   Do not claim that anonymous voting can guarantee one vote per
    real-world person.
-   Define whether a poll permits one vote per browser/session token,
    authenticated account or another explicit eligibility method.
-   Explain limitations to centre administrators.
-   Do not expose individual voting records publicly.
-   Apply rate limiting and abuse protection without turning security
    logs into an identity-tracking system.

The final duplicate-vote method must be selected during technical design
after the privacy and threat model is agreed.

------------------------------------------------------------------------

## 8. Five-stage idea workflow

All idea-tracking integrations must use the platform's agreed five
stages:

1.  Suggested
2.  Under Discussion
3.  Approved
4.  In Progress
5.  Done

The MCP server must not invent additional public stages or silently skip
required workflow checks.

When a tool updates an idea: - Validate the requested transition. -
Check the caller's permission. - Record the previous and new stage. -
Record the responsible role or team where relevant. - Record an update
timestamp. - Add a progress comment where required. - Preserve the
history for the Idea Progress Timeline and impact reporting.

Only approved content may be exposed in public-facing resources.

------------------------------------------------------------------------

## 9. Database and backend connection

The MCP server should connect to the application backend, not directly
to the production database wherever possible.

### Recommended pattern

``` text
MCP Tool
   |
   v
Backend service method / API
   |
   v
Authorisation + validation
   |
   v
Database repository
   |
   v
Persistent database
```

Benefits: - Business rules remain in one place. - The web app and MCP
tools use the same workflows. - Permissions are consistent. - Database
credentials are not exposed to the MCP client. - Auditing and validation
are easier to maintain.

If direct database access is unavoidable for a narrowly scoped read-only
operation, use a dedicated least-privilege database account,
parameterised queries, strict centre scoping and read-only permissions.
Never expose a general SQL execution tool.

### Suggested environment variables

Use a secret manager or protected deployment environment. Do not commit
secrets to source control.

``` dotenv
APP_API_BASE_URL=https://your-app.example
APP_SERVICE_TOKEN=replace-with-secret-from-secret-manager
MCP_TRANSPORT=streamable-http
MCP_SERVER_PORT=3001
MCP_AUTH_ISSUER=https://your-identity-provider.example
MCP_AUDIENCE=youth-centre-mcp
LOG_LEVEL=info
```

These are placeholders. Replace them with real deployment values. Do not
put secrets in frontend JavaScript, public repositories, screenshots or
documentation shared with users.

------------------------------------------------------------------------

## 10. Example MCP client configuration

The exact configuration depends on the MCP client. A local stdio
development configuration may resemble:

``` json
{
  "mcpServers": {
    "youth-centre-dev": {
      "command": "node",
      "args": ["./dist/mcp-server.js"],
      "env": {
        "APP_API_BASE_URL": "http://localhost:3000",
        "MCP_ENVIRONMENT": "development"
      }
    }
  }
}
```

This is an illustrative local-development example. It is not a
production connection and does not include credentials.

For a remote server, configure the MCP client's supported remote-server
connection method and authentication settings using the actual deployed
HTTPS endpoint and identity provider. Do not assume every MCP client
uses the same configuration format.

------------------------------------------------------------------------

## 11. Example tool contract

Illustrative schema for an aggregate centre summary tool:

``` json
{
  "name": "get_centre_summary",
  "description": "Get aggregate metrics for the centre the authenticated caller is authorised to access.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "period": {
        "type": "string",
        "description": "Reporting period in YYYY-MM format."
      }
    },
    "required": ["period"],
    "additionalProperties": false
  }
}
```

The centre ID should be derived from the authenticated caller's
authorised context rather than trusted from an arbitrary user-supplied
argument.

Illustrative response:

``` json
{
  "period": "2026-12",
  "ideas_received": 24,
  "votes_cast": 18,
  "ideas_completed": 8,
  "completion_rate_percent": 33.3,
  "student_submissions": 17,
  "local_community_member_submissions": 7
}
```

All values above are sample data, not live centre statistics.

------------------------------------------------------------------------

## 12. Authentication and connection security

Before production deployment:

1.  Use HTTPS for remote MCP connections.
2.  Use an authentication mechanism supported by the MCP implementation
    and client.
3.  Validate tokens, issuer, audience, expiry and required scopes.
4.  Bind the authenticated identity to the application's user and centre
    permissions.
5.  Apply role checks to every tool and resource.
6.  Rotate secrets and revoke compromised credentials.
7.  Rate-limit requests and protect against abusive inputs.
8.  Validate all tool arguments and returned data.
9.  Keep administrative and moderation tools unavailable to public
    clients.
10. Log administrative actions without logging unnecessary submission
    content or personal data.
11. Establish timeouts, error handling and safe retry behaviour.
12. Review dependency updates and security advisories.

Do not use a shared administrator token for all users. Do not trust a
client-provided `role`, `user_id` or `centre_id` without server-side
verification.

------------------------------------------------------------------------

## 13. Error handling

Use clear, non-sensitive errors.

  -----------------------------------------------------------------------
  Error                               Expected behaviour
  ----------------------------------- -----------------------------------
  Unauthenticated                     Ask the client to authenticate

  Not authorised                      Deny the operation without
                                      revealing restricted data

  Centre access denied                Return a generic access-denied
                                      response

  Invalid input                       Explain which input is invalid
                                      without exposing internals

  Record not found                    Return a safe not-found response

  Invalid workflow transition         Explain that the requested stage
                                      change is not permitted

  Rate limit exceeded                 Ask the client to retry after the
                                      allowed interval

  Backend unavailable                 Return a temporary service error;
                                      do not claim the action succeeded
  -----------------------------------------------------------------------

For a write operation, report success only after the backend confirms
the change has been persisted.

------------------------------------------------------------------------

## 14. Audit and monitoring

Record security-relevant events such as: - Authenticated MCP connection
and disconnection. - Tool name and execution time. - Authorised actor
and centre scope. - Administrative moderation decision. - Idea-stage
changes. - Announcement publication. - Changes to meetings, activities,
clubs, rotas or the charter. - Failed authorisation attempts and
rate-limit events.

Avoid logging: - Passwords, access tokens or secrets. - Unnecessary
personal information. - Hidden identifiers for anonymous contributors. -
Full anonymous submission text unless a specific, documented
safeguarding or operational need requires restricted retention.

Define log access, retention and deletion rules before launch.

------------------------------------------------------------------------

## 15. Testing and acceptance checklist

### Connection

-   [ ] MCP server starts in the development environment.
-   [ ] An MCP client can connect using the chosen transport.
-   [ ] Authentication is required for restricted tools.
-   [ ] Invalid or expired credentials are rejected.
-   [ ] Disconnects and backend failures are handled safely.

### Permissions

-   [ ] Staff can access authorised administration tools.
-   [ ] Youth leaders can access only their permitted tools.
-   [ ] Read-only users cannot perform write operations.
-   [ ] Public QR visitors cannot connect to administrative MCP tools.
-   [ ] One centre cannot access another centre's records.

### Privacy and safeguarding

-   [ ] Anonymous submissions contain no required direct identifiers.
-   [ ] Student / Local Community Member is stored as a self-selected
    category.
-   [ ] MCP tools do not reveal anonymous identities or infer them.
-   [ ] Raw pending submissions and moderation notes are restricted.
-   [ ] Only approved content is available through public-facing
    resources.
-   [ ] Reports suppress potentially identifying small groups.
-   [ ] No individual youth rankings or scores are exposed.

### Workflow

-   [ ] Idea status uses the five agreed stages.
-   [ ] Stage transitions are validated and audited.
-   [ ] Responsibility labels and progress comments persist.
-   [ ] Publishing requires the correct permission and explicit action.
-   [ ] Voting controls follow the documented privacy approach.

### Reliability

-   [ ] Read tools return current authorised data.
-   [ ] Write tools confirm persistence before reporting success.
-   [ ] Retried operations do not create unintended duplicates.
-   [ ] Errors do not reveal secrets or internal implementation details.

------------------------------------------------------------------------

## 16. Implementation plan

### Phase 1 --- Design and foundation

-   Confirm the MCP client(s) to be supported.
-   Select the MCP server SDK and transport.
-   Define authentication and role mapping.
-   Finalise the backend API contracts.
-   Create a development server using sample data.

### Phase 2 --- Read-only integration

-   Implement centre summary.
-   Implement approved ideas and progress reads.
-   Implement activity, club and noticeboard reads.
-   Implement aggregate report reads.
-   Test centre isolation and role-based access.

### Phase 3 --- Controlled write operations

-   Add staff-only moderation actions.
-   Add idea-stage and progress updates.
-   Add activity, rota and meeting management tools.
-   Add explicit publish controls.
-   Add audit logging and idempotency protections.

### Phase 4 --- Security review and pilot

-   Conduct privacy and safeguarding review.
-   Test permissions and cross-centre isolation.
-   Test anonymous submission and voting protections.
-   Test failure, retry and recovery scenarios.
-   Pilot with sample data before any real youth data is introduced.

------------------------------------------------------------------------

## 17. Decisions required before implementation

The project owner and technical team must confirm:

1.  Which MCP client or clients will connect to the server?
2.  Will MCP be used only by staff, or by authorised youth leaders too?
3.  Which backend API and database will the platform use?
4.  Which identity provider will authenticate staff and youth leaders?
5.  Will the MCP server be deployed remotely or run locally?
6.  Which read and write tools are required for the first release?
7.  What voting duplicate-prevention method is acceptable under the
    privacy requirements?
8.  What are the retention and audit-log policies?
9.  Which centre-level permissions and approval rules apply?

Until these decisions and deployment details are supplied, endpoint
URLs, credentials and client-specific connection instructions remain
placeholders.

------------------------------------------------------------------------

## 18. Final recommendation

Treat MCP as a secure, optional integration for authorised staff and
youth-leader workflows---not as the core platform itself.

The web application should continue to provide the QR submission page,
anonymous participation, voting, moderation, idea tracking, centre
management, governance and noticeboard. The backend and database remain
the source of truth. MCP should expose only carefully selected functions
through authenticated, permission-checked tools and resources.

**Guiding principle:** Technology should strengthen youth voice and
staff facilitation while protecting privacy, safeguarding and the
ownership of the centre by its young people.
