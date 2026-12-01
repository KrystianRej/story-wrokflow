# Marking a behaviour

Two questions come first. A behaviour only the code itself would notice, or code nothing calls, gets no mark (`SKILL.md`, walk step 6).

## The three marks

`works`: nothing below points against it.

`looks broken`: the code alone shows a failure. Examples:
- a reachable path that throws;
- a route, text key or function that does not exist;
- a development or test host in shipped code;
- an error dropped where the sibling path tells the customer;
- a layout property accepted and never read;
- an end-to-end journey test, or the product's own text, that expects the opposite.

`cannot tell`: the code looks deliberate, but the outcome needs a person. Examples:
- dates, time zones, money or languages;
- location, recording or what is logged;
- a fallback the customer may misread;
- a difference from the sibling path with no reason in the code;
- a TODO or "temporary" comment;
- a rule in a package outside the repos you were given.

Signs of intent keep a line at `works`: a named constant or setting, a comment that gives a reason, its own text key, the same rule in the sibling path, an end-to-end journey test that expects it. A unit test that asserts the behaviour proves only that the code does it. A swallowed error is a reason to read further: the `catch` and its comment decide the mark.

## Who answers

| Question | Who |
| --- | --- |
| Does a live product use this variant? | QA |
| Is this what the product should do? | PO |
| Unused code, outside packages, hosts and environment values | tech lead |
| A security weakness | tech lead, told directly; never a row or a question |

You mark the line and name the signal. A person decides.
