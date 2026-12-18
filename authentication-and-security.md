# Youth Leadership of the Centre

## Authentication and Security Requirements

**Version:** 1.0\
**Document type:** Security and authentication design specification\
**Status:** Requirements and implementation blueprint --- not a security
certification or evidence of a deployed system.

------------------------------------------------------------------------

## 1. Purpose

This document defines how Youth Leadership of the Centre should
authenticate authorised users, control access, protect information, and
respond to security incidents. It applies to the six core modules, the
six agreed additional features, the public QR contribution journey,
staff administration, youth-leader access, the digital noticeboard,
backend services, databases, file storage, and any optional MCP
integration.

The system supports youth participation and co-creation. Security
controls must protect young people without making ordinary participation
unnecessarily difficult.

## 2. Security objectives

1.  Ensure only authorised staff and youth leaders can access protected
    functions.
2.  Keep each centre's records isolated from other centres.
3.  Allow public QR contributions without requiring a public user
    account.
4.  Protect anonymous submissions from unnecessary identification.
5.  Prevent unapproved, harmful, or sensitive content from appearing
    publicly.
6.  Protect safeguarding information with strict access controls.
7.  Preserve the integrity of votes, decisions, progress records, and
    audit history.
8.  Protect credentials, sessions, APIs, databases, backups, and
    integrations.
9.  Collect and retain only information needed for an approved purpose.
10. Provide a practical process for detecting, responding to, and
    learning from incidents.

## 3. Information classification

Classify information before deciding where it can be stored or
displayed.

  -----------------------------------------------------------------------
  Classification          Examples                Access expectation
  ----------------------- ----------------------- -----------------------
  Public-approved         Approved announcements, Public
                          published activities,   
                          approved ideas and      
                          public progress updates 

  Internal                Draft content, routine  Authorised centre staff
                          staff planning,         and specifically
                          unpublished meeting     authorised youth
                          preparation             leaders where
                                                  appropriate

  Confidential            Staff account details,  Specifically authorised
                          moderation records,     staff
                          non-public voting       
                          administration,         
                          internal audit events   

  Restricted safeguarding Safeguarding            Designated safeguarding
                          disclosures, case       personnel under
                          notes, risk             organisational policy
                          assessments, sensitive  only
                          personal information    
  -----------------------------------------------------------------------

Do not store safeguarding case notes in ordinary idea submissions,
public comments, meeting records, or the general moderation queue.
Provide a separate approved safeguarding process and clear signposting
for users.

## 4. User types and access boundaries

  -----------------------------------------------------------------------
  User type               Authentication          Permitted access
  ----------------------- ----------------------- -----------------------
  Public contributor      No account for the      Submit an idea or
                          public QR journey       feedback; view approved
                                                  public content

  Staff member            Secure staff sign-in    Centre functions
                                                  permitted by assigned
                                                  role

  Youth leader            Separate secure sign-in Limited
                                                  youth-leadership
                                                  planning and approved
                                                  records

  Platform administrator  Privileged account      Technical configuration
                                                  and administration;
                                                  content access only
                                                  when necessary and
                                                  authorised

  Safeguarding lead       Organisationally        Restricted safeguarding
                          approved identity and   system/process, not
                          role                    automatically all
                                                  application data
  -----------------------------------------------------------------------

A public contributor must not gain access to staff routes,
administrative APIs, drafts, moderation records, private meeting notes,
or other centres' data.

## 5. Authentication requirements

### 5.1 Staff accounts

-   Use an established organisational identity provider where available.
-   If local accounts are used, store passwords only using a modern
    password-hashing algorithm with unique salts and suitable work
    factors; never store plaintext or reversibly encrypted passwords.
-   Require strong, unique passwords and screen for commonly compromised
    passwords where supported.
-   Require multi-factor authentication for platform administrators and
    staff roles with privileged access. Prefer phishing-resistant
    methods where feasible.
-   Use secure account invitation and recovery flows.
-   Avoid security questions and knowledge-based recovery.
-   Verify account recovery through the approved identity provider or a
    controlled organisational process.
-   Disable or suspend accounts promptly when staff leave or no longer
    need access.
-   Do not share staff accounts.

### 5.2 Youth-leader accounts

-   Create accounts only where the organisation has approved the need
    and process.
-   Use age-appropriate, accessible sign-in and recovery arrangements
    consistent with organisational policy.
-   Grant only the permissions needed for youth-leadership activities.
-   Do not expose private staff moderation, safeguarding, or
    account-administration information.
-   Review permissions when a youth leader's role changes or ends.

### 5.3 Public QR contributors

-   Do not require account creation for ordinary suggestions and
    feedback.
-   Do not ask for a name, phone number, email address, student ID, or
    other direct identifier when anonymous submission is selected.
-   Explain clearly what information is collected and who can see a
    submission.
-   The Student / Local Community Member category is self-selected and
    must not be presented as verified identity.
-   Do not use covert device fingerprinting, invasive tracking, or
    identity inference to enforce voting or participation limits.
-   Apply proportionate anti-abuse controls, such as rate limits and
    moderation, while disclosing any meaningful limits to participation.

## 6. Session management

For authenticated sessions:

-   Use HTTPS for all application traffic.
-   Set cookies with `Secure`, `HttpOnly`, and an appropriate `SameSite`
    policy.
-   Use short-lived sessions or access tokens with controlled renewal
    and revocation.
-   Set idle and absolute session timeouts based on organisational risk
    assessment.
-   Invalidate sessions on logout, account suspension, password reset,
    and material permission changes.
-   Protect state-changing requests against cross-site request forgery
    where cookie-based authentication is used.
-   Do not store long-lived credentials in browser local storage.
-   Re-authenticate for sensitive administrative actions where
    appropriate.
-   Avoid exposing session tokens in URLs, logs, analytics, screenshots,
    or error messages.

Public QR sessions should not silently become authenticated staff
sessions.

## 7. Role-based access control

Implement authorisation on the backend for every protected operation.
Hiding a button in the frontend is not an access-control mechanism.

Suggested permissions:

  ------------------------------------------------------------------------------
  Capability                Public   Youth leader   Centre staff  Platform admin
  -------------- ----------------- -------------- -------------- ---------------
  Submit public                Yes        Yes, if        Yes, if Yes, if desired
  contribution                            desired        desired 

  View approved                Yes            Yes            Yes             Yes
  public content                                                 

  View                          No        Only if    Yes, within         Only if
  unpublished                          explicitly         centre   operationally
  submissions                            assigned                      necessary

  Moderate                      No  No by default    Yes, within         Only if
  submissions                                             centre    specifically
                                                                      authorised

  Publish                       No  No by default    Yes, within   Configuration
  noticeboard                                             centre          only /
  content                                                             authorised

  Manage                        No        Limited    Yes, within   Configuration
  activities and                   assigned tasks         centre          only /
  rota                                                                authorised

  Manage                        No Assigned youth    Yes, within   Configuration
  governance                              records         centre          only /
  records                                                             authorised

  View aggregate   Public-approved       Approved    Yes, within   Operationally
  reports           summaries only      summaries         centre       necessary

  Manage users                  No             No    Limited, if             Yes
  and roles                                            delegated 

  Access                        No             No           Only    No automatic
  safeguarding                                        designated          access
  case records                                      personnel in 
                                                        separate 
                                                        approved 
                                                          system 
  ------------------------------------------------------------------------------

Review this matrix with programme and safeguarding owners before launch.
Keep privileged roles small and separately approved.

## 8. Centre-level data isolation

Every centre-owned record must be associated with a centre identifier.
The backend must derive or validate the user's permitted centre scope
from the authenticated session and role assignments.

Requirements:

-   Never trust a centre identifier supplied by the browser without
    server-side authorisation.
-   Apply centre scoping to reads, writes, updates, exports, searches,
    background jobs, and reports.
-   Check object-level permissions on every record identifier.
-   Prevent insecure direct object reference (IDOR) vulnerabilities.
-   Test attempts to access another centre by changing URL parameters,
    request bodies, IDs, or API paths.
-   Ensure caches, file links, exports, and analytics do not mix centre
    data.
-   Use database constraints or row-level security where suitable as
    defence in depth.

## 9. Public submission, moderation and publication security

-   Validate and normalise all submitted fields on the server.
-   Apply length limits and safe content handling.
-   Encode output appropriately to prevent cross-site scripting.
-   Do not render user-submitted HTML or scripts.
-   Treat links and uploaded files as untrusted.
-   Keep submissions private until a staff moderation decision is
    recorded.
-   Record moderation decisions and timestamps.
-   Separate public progress comments from private staff notes.
-   Ensure rejected or pending content cannot appear in search, public
    APIs, noticeboards, reports, or cached pages.
-   Provide a safe route for reporting harmful content.
-   Explain that the suggestion platform is not an emergency or
    confidential safeguarding channel.

## 10. Voting and poll security

The platform should describe voting limits honestly. Anonymous QR access
cannot reliably prove that each vote comes from a distinct person
without collecting or inferring additional identity information.

Controls should include:

-   Staff-approved poll questions, options, opening and closing dates.
-   Clear explanation of whether voting is anonymous and what anti-abuse
    controls are used.
-   Server-side validation that a poll is open and belongs to the
    correct centre.
-   Rate limiting and proportionate abuse detection.
-   Duplicate-vote controls only to the extent supported by the chosen
    privacy model.
-   No covert fingerprinting or hidden identity matching.
-   Audit records for poll configuration and administrative changes.
-   Restricted access to raw vote records; publish aggregate results
    only.
-   Suppression of small-group results where they could identify a
    participant.

Before launch, document the selected voting model, its limitations,
retention period, and user-facing explanation.

## 11. Data protection and privacy

-   Define the purpose and lawful basis for each category of personal
    information with the organisation's privacy owner.
-   Collect the minimum information necessary.
-   Make anonymous submission genuinely free of direct identity fields.
-   Do not infer or verify a contributor's student/community category.
-   Avoid collecting precise location, contact details, demographic
    attributes, or device identifiers unless separately justified,
    approved, and disclosed.
-   Separate operational security logs from contribution content.
-   Define retention and deletion periods for submissions, accounts,
    votes, audit events, and backups.
-   Provide a process for handling access, correction, deletion, and
    other applicable privacy requests.
-   Restrict exports and downloads; record sensitive administrative
    exports.
-   Use aggregate reporting and suppress small groups to reduce
    re-identification risk.
-   Review analytics and third-party services before enabling them.
-   Do not use real youth information in development or routine testing.

The organisation's privacy and legal owners should confirm applicable
child-data, consent, notice, retention, and data-protection obligations
for the locations in which the service operates.

## 12. Application and API security

-   Use HTTPS/TLS for all network connections.
-   Validate all inputs on the server using allow-lists where practical.
-   Apply output encoding and parameterised database queries.
-   Use CSRF protection where relevant and a restrictive Content
    Security Policy.
-   Configure CORS to allow only approved application origins.
-   Rate-limit authentication, public submissions, voting, and other
    abuse-prone endpoints.
-   Return generic authentication errors that do not reveal whether an
    account exists.
-   Avoid verbose production error responses and stack traces.
-   Keep dependencies and runtimes patched; scan dependencies and build
    artefacts.
-   Protect administrative endpoints with authentication, authorisation,
    and audit logging.
-   Use secure headers and disable unnecessary services and debug
    endpoints.
-   Validate file type, size, and content; scan uploads where supported;
    store files outside executable web paths.
-   Do not allow user-supplied file paths or unrestricted remote URL
    fetching.

## 13. Database, secrets and infrastructure

### Database

-   Do not expose the database directly to the public internet.
-   Use separate least-privilege database identities for application
    services and migrations.
-   Encrypt database connections and storage using approved platform
    controls.
-   Back up data on a defined schedule and test restoration.
-   Restrict database administration to approved operators.
-   Apply schema migrations through reviewed deployment processes.
-   Monitor unusual access and failed database operations.

### Secrets

-   Store credentials, signing keys, API tokens, and encryption keys in
    an approved secrets manager.
-   Use different secrets for development, test, pilot, and production.
-   Rotate secrets when exposure is suspected and according to policy.
-   Never commit secrets to source control or include them in logs.
-   Limit which services and people can retrieve each secret.

### Hosting and infrastructure

-   Use supported operating-system and runtime versions.
-   Restrict administrative access to approved channels and named
    operators.
-   Enable security updates and vulnerability monitoring.
-   Separate environments and network permissions.
-   Protect backups and deployment pipelines.
-   Define recovery objectives and test the recovery process.

## 14. Logging, monitoring and audit

Record security-relevant events such as:

-   Successful and failed staff sign-ins
-   Account invitations, suspension, recovery, and role changes
-   Privileged administrative actions
-   Moderation decisions and publication changes
-   Changes to polls and voting configuration
-   Access denials and suspected cross-centre access attempts
-   Data exports and sensitive configuration changes
-   Security-relevant integration and MCP actions

Logs must not contain passwords, session tokens, full authentication
secrets, or unnecessary submission content. Avoid logging identifying
details from anonymous contributions unless there is a documented,
approved security necessity.

Protect logs from unauthorised modification, restrict access, define
retention, and alert on suspicious patterns. Audit records should
identify the acting account/role for authenticated actions without
exposing private information publicly.

## 15. Optional MCP integration security

MCP is optional. It must not be used for public QR submissions.

If introduced:

-   Run the MCP server in a controlled environment.
-   Require authenticated clients and verify authorisation for every
    tool call.
-   Reuse the application's role and centre-level access rules.
-   Expose narrowly scoped business operations, not unrestricted SQL or
    database proxy tools.
-   Validate every argument and enforce server-side constraints.
-   Use read-only tools by default; require explicit authorisation for
    state-changing actions.
-   Audit administrative tool calls.
-   Protect transport credentials and rotate them when necessary.
-   Test cross-centre access, permission escalation, replay, malformed
    input, and error handling.
-   Do not expose safeguarding records through MCP unless a separately
    approved system and access model explicitly permits it.

## 16. Backup, recovery and business continuity

-   Set backup frequency and retention according to approved recovery
    objectives.
-   Encrypt backups and restrict access.
-   Store backups separately from the primary environment where
    feasible.
-   Test restoration periodically, including database and file storage.
-   Document who can initiate recovery and who approves it.
-   Define how staff will communicate service interruptions to centres.
-   Ensure restored environments retain correct centre isolation and
    permissions.
-   Do not restore production personal data into development or test
    environments without an approved, protected process.

## 17. Security incident response

Maintain a documented response process:

1.  **Identify:** Receive an alert or report and record the time,
    system, and observed impact.
2.  **Triage:** Assess severity, affected centres, information types,
    and potential risk to young people.
3.  **Contain:** Disable affected accounts, revoke tokens, restrict
    endpoints, or isolate affected services as appropriate.
4.  **Preserve evidence:** Secure relevant logs and records without
    unnecessarily copying sensitive content.
5.  **Escalate:** Notify the designated technical lead, organisational
    security contact, privacy owner, and safeguarding lead when
    relevant.
6.  **Assess obligations:** The organisation's responsible personnel
    determine notification and reporting duties under applicable policy
    and law.
7.  **Recover:** Restore trusted services, rotate compromised secrets,
    and verify access controls.
8.  **Communicate:** Provide accurate, approved updates to affected
    stakeholders.
9.  **Learn:** Document root cause, impact, corrective actions, owners,
    and due dates.

Do not investigate safeguarding disclosures through ordinary technical
support channels. Follow the organisation's safeguarding procedure.

## 18. Security testing and release gates

Complete and record the following before pilot and production:

-   [ ] Authentication and account recovery tests
-   [ ] MFA tests for privileged roles
-   [ ] Session expiry, logout, and revocation tests
-   [ ] Role-permission tests for every protected module
-   [ ] Cross-centre access and IDOR tests
-   [ ] Anonymous submission privacy review
-   [ ] Moderation and publication access tests
-   [ ] XSS, CSRF, injection, and input-validation tests
-   [ ] API rate-limit and abuse-control tests
-   [ ] File-upload security tests, if uploads are enabled
-   [ ] Voting privacy and abuse-model review
-   [ ] Secrets and dependency scanning
-   [ ] Database backup and restoration test
-   [ ] Logging and audit review
-   [ ] MCP security tests, if MCP is enabled
-   [ ] Incident-response tabletop exercise
-   [ ] Accessibility and low-bandwidth checks
-   [ ] Privacy and safeguarding sign-off

Do not launch with unresolved critical or high-severity security
defects. Record accepted residual risks with an owner, rationale, and
review date.

## 19. Operational ownership

Assign named organisational roles for:

  Responsibility                  Owner to assign
  ------------------------------- -----------------
  Product and release approval    
  Application security            
  Infrastructure and backups      
  Staff account administration    
  Centre access review            
  Moderation operations           
  Safeguarding escalation         
  Privacy and data requests       
  Incident coordination           
  Vendor and integration review   

Review access at onboarding, role change, offboarding, and at a regular
interval set by the organisation.

## 20. Security sign-off record

  Item                                Record
  ----------------------------------- --------
  Release / version                   
  Environment                         
  Centres in scope                    
  Security test report reference      
  Privacy review owner/date           
  Safeguarding review owner/date      
  Critical/high defects outstanding   
  Accepted residual risks             
  Incident contact confirmed          
  Backup restoration verified         
  Approver                            
  Approval date                       

------------------------------------------------------------------------

**Document control:** Version 1.0. Review this specification before each
major release and whenever authentication, hosting, data collection,
integrations, or safeguarding processes change.
