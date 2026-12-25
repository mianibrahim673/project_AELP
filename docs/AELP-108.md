# AELP-108: Freelancer skills and portfolio

**Story:** As a freelancer, I want to add my skills and portfolio so that clients can see what I have made.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Freelancer "Settings" mein "Skills and portfolio" tab kholta hai (`/freelancer/settings/portfolio`).
2. Skills aur experience add karta hai, phir "Save skills and experience" dabata hai.
3. "Add project" se project add karta hai: title, short description, link, skills used aur cover picture. Link, skills aur cover zaroori nahi.
4. Project ke "Edit" se usay badalta ya delete karta hai.
5. "Preview" se dekhta hai ke clients ko poori profile kaisi nazar aayegi.

## Kya kab save hota hai

| Cheez | Kab save hoti hai |
| --- | --- |
| Skills aur experience | "Save skills and experience" dabane par |
| Project aur us ka cover | Window mein "Save project" dabane par, foran |
| Project delete karna | "Yes, delete" dabane par, foran |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Dono tabs aur un ka data | `web/src/pages/FreelancerProfile.jsx` |
| Skills and portfolio tab | `web/src/pages/FreelancerWork.jsx` |
| Project ki window | `web/src/components/PortfolioForm.jsx` |
| Projects ki grid | `web/src/components/PortfolioGrid.jsx` |
| Experience, instructor aur freelancer dono ke liye | `web/src/components/ExperienceCard.jsx` |
| Projects ki API | `server/src/controllers/portfolioController.js` |
| Project ka model | `server/src/models/PortfolioItem.js` |
| Form ke rules | `server/src/validators/profile.js` |
| Cover ki picture tayyar karna | `server/src/services/photo.js` |
| Tests | `server/test/profile.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/profile/freelancer` | Poori profile, skills, experience aur projects ke sath |
| `PUT /api/profile/freelancer/background` | Skills aur experience save karna |
| `POST /api/profile/freelancer/portfolio` | Naya project |
| `PUT /api/profile/freelancer/portfolio/:id` | Project badalna |
| `DELETE /api/profile/freelancer/portfolio/:id` | Project aur us ki picture delete karna |
| `PUT /api/profile/freelancer/portfolio/:id/cover` | Cover lagana ya badalna |
| `DELETE /api/profile/freelancer/portfolio/:id/cover` | Cover hatana |

## Limits

- 12 projects, 10 skills, har project mein 10 skills.
- Title 2 se 80 characters, description 10 se 500.
- Cover JPG ya PNG, 2 MB tak.

## Yeh aise kyun banaya

- **Koi doosre ka project nahi badal sakta.** Server project ko hamesha id aur login wale user, dono se dhoondta hai. Doosre ka project "not found" aata hai.
- **Link sirf `http` ya `https` ka ho sakta hai.** `javascript:` wala link client ke browser mein code chala sakta tha.
- **Picture ka asal content check hota hai,** sirf file ka naam nahi. Phir server usay 960 x 540 ki nayi JPG bana kar save karta hai.
- **Purani picture delete ho jati hai** jab cover badle, hate, ya project delete ho.
- **Model ka naam PortfolioItem hai, Project nahi,** kyunke "Project" baad mein clients ke post kiye hue kaam ka naam hoga.
- **Dono tabs ka data ek jagah hai,** is liye tab badalne se woh changes nahi jate jo abhi save nahi hue. Page band ya reload karne se chale jate hain.

## Figma se farq (screen 063)

- "Save skills and experience" ka button aur us ke sath ka text Figma mein nahi hai. Is se pata chalta hai ke kya kab save hota hai.
- "Preview" ka button is tab par bhi hai.
- Project ki window ki Figma screen Sprint 1 mein nahi hai, is liye woh sada rakhi hai.
- Cover na ho to sada rang aata hai.

## Chala kar dekhein

```powershell
cd D:\project_AELP\server
npm.cmd test
```

Server aur website chal rahe hon to freelancer account se login karein, "Settings" kholein, phir "Skills and portfolio".

## Commit aur push (Ibrahim)

**1. Naam check karein.** `Ibrahim Sajid` aana chahiye:

```powershell
cd D:\project_AELP
git config user.name
```

**2. Dekhein kya commit hoga.** List mein `.env`, `uploads` ya `node_modules` nahi hona chahiye:

```powershell
git add .
git status
```

**3. Commit aur push karein:**

```powershell
git commit -m "AELP-108 Add freelancer skills and portfolio"
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par aap ka naam hai.

## Push ke BAAD: naam badlein

Agli story AELP-137 Abdul Baqi ki hai. Yeh commands sirf is push ke baad chalayein, pehle nahi:

```powershell
git config user.name "Abdul Baqi"
git config user.email "ABDUL_BAQI_KI_GITHUB_EMAIL"
```
