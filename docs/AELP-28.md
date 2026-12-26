# AELP-28: Course ki files dekhna

**Story:** As a student, I want to access course resources and attachments so that I can use the provided learning material.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## Pehle se kya bana hua tha

AELP-21 mein course ke page par "Files" ka card bana tha, "Download" ke sath. Sirf enrolled student files le sakta hai.

## Is story mein kya naya hai

1. "Files" card par **"Search all files"** se ek alag page khulta hai: "Course files".
2. Wahan saari files section ke hisaab se hain, type (PDF, DOCX, PPTX, ZIP) aur size ke sath.
3. File ka naam likh kar search aur type ka filter.
4. PDF par **"Open"** se file browser ke naye tab mein khulti hai. Baqi types sirf download hoti hain.

Instructor ne "Allow download" off rakha ho to na "Open" aata hai na "Download".

## Code kahan hai

| Kaam | File |
| --- | --- |
| PDF browser mein bhejna (`viewLearningFile`) | `server/src/controllers/learningController.js` |
| File ke headers (`sendResource`) | `server/src/controllers/courseFiles.js` |
| "Course files" page | `web/src/pages/LearnFiles.jsx` |
| Files ki list, dono pages ke liye | `web/src/components/CourseFiles.jsx` |
| "Open" ka button | `web/src/components/OpenPdf.jsx` |
| Tests | `server/test/learning.test.js` |

## API

Login, student ka role aur course mein enrollment zaroori hai.

| Request | Kaam |
| --- | --- |
| `GET /api/student/learning/:id/resources/:resourceId/view` | PDF browser mein dikhana |
| `GET /api/student/learning/:id/resources/:resourceId/file` | Download (AELP-21 se) |

## Yeh aise kyun banaya

- **"Open" ke check wohi hain jo download ke.** Jo file browser mein nazar aati hai woh save bhi ho sakti hai. Is liye download off ho to PDF khulti bhi nahi.
- **Sirf PDF khulti hai.** Browser DOCX, PPTX aur ZIP khud nahi dikha sakta.
- **`Content-Disposition`:** `attachment` se browser file download karta hai, `inline` se dikhata hai. Farq sirf is header ka hai.
- **Naya tab click ke waqt hi khulta hai,** kyunke baad mein khulne wala tab browser rok deta hai. File server par na ho to tab band hota hai aur page wajah likhta hai.
- **Search browser mein hota hai.** Ek course mein zyada se zyada 30 files hain, is liye server se dobara poochne ki zaroorat nahi.

## Abhi kya nahi hai

- Student apni taraf se file upload nahi kar sakta.
- Figma screen 240 (offline lessons) mobile app ke liye hai, website ke liye nahi.

## Chala kar dekhein

1. Student se aisa course kholein jis mein PDF ho, phir "Search all files" dabayein.
2. PDF par "Open" dabayein. Naye tab mein khulni chahiye.
3. Search mein file ka naam likhein.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Ibrahim)

**1. Naam dekhein.** `Ibrahim Sajid` aana chahiye:

```powershell
cd D:\project_AELP
```

```powershell
git config user.name
```

**2. Dekhein kya commit hoga.** List mein `.env`, `uploads` ya `node_modules` nahi hona chahiye:

```powershell
git add .
```

```powershell
git status
```

**3. Commit aur push karein:**

```powershell
git commit -m "AELP-28 Course files in one place"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
