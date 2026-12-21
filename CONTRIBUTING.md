# Contributing to MosaicShield

## 1. Purpose

MosaicShield is an AI-powered personal privacy copilot
designed to help users identify, understand and reduce
unintentional privacy exposure.

This document establishes the development standards,
collaboration practices and contribution guidelines
for all project members.

## 2. Team Structure

| Member | Responsibility | Development Branch |
|---|---|---|
| Pratanu Bhattacharyya | AI Engine and Integration | ai-engine |
| Sagnik Mukherjee | Backend Development | backend |
| Tanjoli Dutta | Frontend Development | frontend |

All three members have equal standing within the team
and share responsibility for the project's success.

## 3. Branching Strategy

- main: Stable and integrated project version.
- ai-engine: AI development and browser extension integration.
- backend: Backend architecture, APIs and privacy processing.
- frontend: User interface and frontend development.

Developers should work on their assigned branches.

Do not directly commit development changes to main.

All changes to main must be submitted through pull requests.

Synchronize development branches with main when necessary.

Do not delete another member's branch without team approval.

## 4. Development Workflow

1. Review the assigned GitHub issue.
2. Check its milestone and dependencies.
3. Move the issue from Ready to In Progress.
4. Develop the assigned functionality.
5. Test the implementation locally.
6. Commit changes to the assigned development branch.
7. Create a pull request when integration is required.
8. Move the issue to In Review.
9. Resolve identified problems and review feedback.
10. Merge the changes after validation.
11. Move the completed issue to Done.

## 5. Commit Message Guidelines

Use clear and descriptive commit messages.

Recommended format:

    type: short description

Examples:

    feat: implement sensitive information detection
    fix: resolve image upload error
    docs: update installation instructions
    test: add privacy detection test cases
    refactor: improve risk scoring architecture
    chore: update project dependencies
    style: improve frontend layout

Avoid unclear commit messages such as:

    update
    changes
    final
    fixed everything

## 6. Pull Request Guidelines

Every pull request should include:

- A descriptive title.
- A summary of the implemented changes.
- Related GitHub issue numbers.
- Testing results.
- Known limitations, if applicable.
- Screenshots for significant interface changes.

Before merging:

- Verify that the changes work correctly.
- Resolve merge conflicts.
- Resolve review conversations.
- Check compatibility with other project modules.
- Ensure that no sensitive information is included.
- Request team review whenever practical.

Major architectural changes should be discussed
with all team members before merging.

## 7. Code Quality Standards

- Write readable and maintainable code.
- Use meaningful variable and function names.
- Maintain consistent formatting.
- Organize code into appropriate modules.
- Document complex algorithms.
- Handle errors appropriately.
- Avoid unnecessary dependencies.
- Remove unused code and debugging statements.
- Test important functionality before integration.

## 8. Privacy and Security Standards

Privacy is a fundamental requirement of MosaicShield.

All contributors must:

- Prioritize local data processing wherever possible.
- Obtain explicit consent before accessing location data.
- Avoid unnecessary collection of personal information.
- Never upload real private user photographs to GitHub.
- Never commit API keys, passwords or access tokens.
- Never commit private location histories.
- Use synthetic or consented test data.
- Preserve original user content during protective editing.
- Allow users to review recommended modifications.
- Clearly communicate uncertainty and detection limitations.
- Avoid unauthorized surveillance or identity tracking.

## 9. AI Usage and Originality

AI-assisted development is permitted subject to
the official hackathon rules.

Contributors must:

- Understand and validate AI-generated code.
- Test AI-generated implementations.
- Document significant AI assistance.
- Update AI_DISCLOSURE.md when necessary.
- Respect third-party software licenses.
- Credit external resources appropriately.
- Follow hackathon originality requirements.
- Avoid presenting unimplemented features as completed.

## 10. Testing Requirements

Each contributor is responsible for testing their
assigned functionality.

Testing should include:

- Functional testing.
- Integration testing.
- Error handling.
- Privacy and security validation.
- Performance testing where applicable.
- User experience and accessibility testing.

Identified bugs should be documented and resolved
according to their severity.

## 11. Project Management

The MosaicShield Development Tracker is the primary
platform for tracking project progress.

Contributors should:

- Maintain accurate issue statuses.
- Follow assigned milestones and deadlines.
- Communicate technical blockers promptly.
- Respect task dependencies.
- Document significant development decisions.
- Update issue checklists as work progresses.
- Coordinate changes affecting other modules.

## 12. Team Collaboration

All team members are expected to:

- Treat each other respectfully.
- Maintain transparent communication.
- Participate in important project decisions.
- Support other members when necessary.
- Share knowledge and technical findings.
- Respect individual contributions.
- Avoid unauthorized changes to another member's work.
- Participate in final testing and presentation.

Project ownership, recognition and responsibility
are shared equally among the three team members.

## 13. Final Submission

Before the final hackathon submission, the team must:

- Verify all essential features.
- Resolve critical bugs.
- Complete technical documentation.
- Verify AI usage disclosure.
- Confirm public repository accessibility.
- Review official submission requirements.
- Prepare the demonstration video.
- Obtain approval from all three team members.

## 14. License

Contributions to MosaicShield are subject to the
MIT License included in this repository.

## 15. Commitment

Every contribution should support MosaicShield's
core mission:

Share your life, not your privacy.
