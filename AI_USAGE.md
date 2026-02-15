# AI Usage in This Project

## AI Tools Used

- **Claude Code** - Main coding, debugging, fixes
- **Gemini** - Added WebSocket support and UI improvements
- **GPT** - Generated prompts for working efficiently with Claude

## Prompts

### Initial Prompt

I wanted Claude to work in an organized way, so I asked GPT to write me a good prompt:

> Give me a strong prompt for Claude Code that will force use of the attached specification, work according to organized subtasks without jumping around, a brief explanation before each implementation he suggests, and asking me questions before each step to make sure he understands the specification and the overall picture.

### Other Prompts That Worked Well

- "Now you will begin to characterize the assignment attached in the file: /Downloads/hw_assignment1.pdf"
- "Continue, but before that, review the project again because in the meantime Gemini has made changes to it and made some progress. Accurately characterize the current situation, assess what is missing to complete the task, and suggest improvements to the existing situation if necessary."

## Bugs Created by AI

I encountered 9 bugs that AI created:

| Issue                              | What Happened                                                        | How I Fixed It                      |
| ---------------------------------- | -------------------------------------------------------------------- | ----------------------------------- |
| Wrong modal selector               | AI assumed button says "Continue" but site uses `button.close-modal` | Manually checked HTML and fixed     |
| Ads blocking clicks                | Playwright couldn't click because ad iframe was blocking             | Added `hideAds()` and `force: true` |
| networkidle not working            | Ads keep loading so network is never idle                            | Switched to `domcontentloaded`      |
| Duplicate imports                  | Gemini and Claude edited the same file                               | Deleted duplicates                  |
| Missing types in client            | Gemini added code using types that weren't defined                   | Added the types                     |
| Chip not imported                  | Claude used a component without importing it                         | Added to imports                    |
| Unused imports                     | Leftover imports from deleted code                                   | Cleaned up                          |
| connectionId not defined in Logger | Code sent a parameter the type didn't support                        | Extended the type                   |
| Test timeout too short             | 60 seconds not enough for full automation                            | Increased to 3 minutes              |

## Security

- All credentials are test data from a demo site (automationexercise.com)
- No real API keys or passwords
- Environment variables in .env which doesn't go to git
