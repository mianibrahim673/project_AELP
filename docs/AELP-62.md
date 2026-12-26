# AELP-62: Course publish ya unpublish karna

**Story:** As an instructor, I want to publish or unpublish a course so that I control when students can find it.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

**Pehli dafa publish karna:**

1. Instructor "Price and publish" par "Submit for review" dabata hai (AELP-60).
2. Admin "Course reviews" mein course kholta hai, videos dekhta hai aur files download karta hai.
3. Checklist ke teeno nishan laga kar "Approve course" dabata hai. Ya wajah likh kar "Send back" dabata hai.
4. Approve ho to course **Published**. Wapas aaye to **Draft**, aur instructor ko wajah nazar aati hai.

**Us ke baad:** instructor khud "Unpublish" aur "Publish again" kar sakta hai, dobara review ke baghair.

**Published course ki nayi maloomat** (AELP-61) bhi isi admin page par approve ya wapas hoti hai.

## Status

| Status | Matlab |
| --- | --- |
| Draft | Sirf instructor dekhta hai, sab badal sakta hai |
| In review | Admin ka intezar |
| Published | Students dhoond sakte hain |
| Unpublished | Admin check kar chuka, lekin abhi chupa hua hai |

Agar instructor ne publish ka din chuna tha to approve hone ke baad course us din khulta hai. "Publish now" se foran khul jata hai.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Admin ki list, approve, wapas bhejna | `server/src/controllers/reviewController.js` |
| Publish aur unpublish | `server/src/controllers/courseController.js` |
| Kaunsa course students ko nazar aata hai | `server/src/services/courseVisibility.js` |
| Private videos aur files bhejna | `server/src/controllers/courseFiles.js` |
| Admin ke pages | `web/src/pages/AdminReviews.jsx`, `AdminReview.jsx` |
| Instructor ke buttons | `web/src/components/ReviewNotice.jsx` |
| Tests | `server/test/review.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/admin/reviews` aur `/:id` | Kya intezar mein hai |
| `POST /api/admin/reviews/:id/approve` | Approve |
| `POST /api/admin/reviews/:id/refuse` | Wajah ke saath wapas |
| `POST /api/instructor/courses/:id/publish` | Dobara ya foran publish |
| `POST /api/instructor/courses/:id/unpublish` | Chupana |

## Yeh aise kyun banaya

- **Pehli dafa sirf admin publish karta hai.** Instructor `publish` khud bheje to draft par 409 milta hai.
- **"Unpublished" alag status hai, draft nahi.** Is mein lessons (siwaye "Free preview" switch ke, AELP-20) aur files band rehte hain, kyunke enrolled students course khol sakte rahenge. Warna instructor chupa kar lessons badalta aur dobara publish kar deta.
- **Admin usi version ko approve karta hai jo parha.** Page ek `version` wapas bhejta hai. Beech mein course badal gaya ho to server 409 deta hai.
- **Do admins ek saath faisla karein to sirf ek chalta hai,** kyunke status database ki search ke andar check hota hai.
- **Publish ke din ke liye koi timer nahi chalta.** Har search us din ko aaj se milati hai.
- **Admin course sirf tab dekh sakta hai jab woh intezar mein ho.** Drafts admin ko nahi khulte.

## Abhi kya nahi hai

- Students ka course dhoondne wala page AELP-17 mein aur enroll karna AELP-21 mein aayega.
- Approve ya wapas hone par email nahi jati.

## Chala kar dekhein

1. Instructor account se ek mukammal course submit karein.
2. Admin account se "Course reviews" kholein aur wajah likh kar wapas bhejein.
3. Instructor se wajah parhein aur dobara submit karein.
4. Admin se approve karein, phir instructor se "Unpublish" aur "Publish again" dabayein.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Ibrahim)

**1. Naam badlein.** Pichli story Abdul Baqi ki thi:

```powershell
cd D:\project_AELP
```

```powershell
git config user.name "Ibrahim Sajid"
```

```powershell
git config user.email "IBRAHIM_KI_GITHUB_EMAIL"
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
git commit -m "AELP-62 Publish or unpublish course"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
