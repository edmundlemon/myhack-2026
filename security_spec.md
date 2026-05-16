# EcoLink Security Specification

## Data Invariants
1. A User Profile must be created by the owner of the UID.
2. A Startup must be linked to a valid Founder UID.
3. A Connection must involve two distinct users and have a valid AI-generated reasoning field if accepted.
4. Users cannot modify their own verification status (isVerified).

## The Dirty Dozen (Test Payloads)
1. Spoof Owner: Create a profile with someone else's UID.
2. Shadow Field: Update profile with `isVerified: true`.
3. ID Poisoning: Create a startup with a 1MB string as ID.
4. Orphaned Startup: Create a startup without a founderId.
5. Unauthorized Read: Read another user's private connections as a random user.
6. Status Shortcut: Update connection status from 'pending' to 'accepted' as the sender (only receiver should accept).
7. Identity Integrity: Update someone else's startup stage.
8. Email Spoof: Access as a user with unverified email.
9. Time Spoof: Client-provided `createdAt` set to the future.
10. Massive Bio: Update profile bio with 2MB of text.
11. Key Injection: Update startup with a new key `admin: true`.
12. Role Swap: Change role from 'talent' to 'investor' after profile creation (role should be immutable or strictly governed).

## Success Criteria
All "Dirty Dozen" payloads must return `PERMISSION_DENIED`.
