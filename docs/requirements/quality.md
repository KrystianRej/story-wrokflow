# Quality requirements

Ranked goals: a hook never blocks a developer by mistake; the scripts run on a fresh Windows PC with only Node and Git;
the text stays readable for a Sonnet agent.

| ID | Requirement | Source | Proof |
| --- | --- | --- | --- |
| SW-NFR-PORT-1 | The scripts shall run on Node 20 or later with no npm dependencies. | CONTRACTS 1 | unit |
| SW-NFR-PORT-2 | The scripts shall treat Windows and POSIX paths alike. | CONTRACTS 4 | unit |
| SW-NFR-PERF-1 | Each hook shall return within 5 seconds on a repo of 10,000 files. | CONTRACTS 9 | unit |
| SW-NFR-NAMES-1 | The repository shall contain no word from the banned-words list. | proposal section 1 | CI |

None for availability, data, privacy, security beyond the hooks, monitoring and languages: the plugin runs on the
developer's PC, stores only working files there, and has one language (English).
