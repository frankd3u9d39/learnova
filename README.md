# Learnova: your AI lecturer

A free AI lecturer for JAMB, WAEC, NECO and university students. Students upload their notes, and Lexi teaches each topic with lessons, quizzes and flashcards.

## Project structure
| Folder | What it holds |
| --- | --- |
| `frontend` | The website (React + Vite) |
| `backend` | Accounts, uploads, database and API (Express + SQLite, Node 22.13+) |
| `Ai service` | Lexi's prompts and all calls to the AI model |

The `backend` and `Ai service` folders are empty here: their code is not published.

## Run the frontend
```powershell
cd frontend
npm install
npm run dev
```
It opens on http://localhost:5173. Without the backend you can see the landing page, but not log in or use the AI.
