# AELP-17: Course search karna

**Story:** As a student, I want to search courses by title or topic so that I can find what I want to learn.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. "Courses" kholta hai. Visitor ke liye `/courses`, student ke dashboard mein `/student/courses`. Account zaroori nahi.
2. Published courses cards mein nazar aate hain, sab se naya pehle.
3. Title, topic ya instructor ka naam likh kar "Search" dabata hai.
4. 12 se zyada courses hon to "Show more" se agle aate hain.

## Search kahan dekhta hai

Har lafz in mein se kisi ek jagah milna chahiye:

- course ka title
- "What students will learn" (outcomes)
- category ka naam. "Design" likhne se us ki subcategories ke courses bhi aate hain
- instructor ka naam

Lafzon ki tarteeb aur chote bare huroof se farq nahi parta. "react bilal" se Bilal ke React wale courses aate hain.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Lafzon se database ki search banana | `server/src/services/courseSearch.js` |
| Courses ki list bhejna | `server/src/controllers/catalogController.js` |
| Address se `q` aur `page` parhna | `server/src/validators/catalog.js` |
| Search aur cards | `web/src/components/CourseBrowser.jsx`, `CourseCard.jsx` |
| Do pages | `web/src/pages/Courses.jsx`, `StudentCourses.jsx` |
| Visitor ka header | `web/src/components/VisitorHeader.jsx` |
| Tests | `server/test/catalog.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/courses?q=react&page=1` | 12 courses, kul tadaad (`total`), aur kya aur bhi hain (`hasMore`) |

## Yeh aise kyun banaya

- **Sirf published courses aate hain,** aur woh bhi jin ka publish ka din aa chuka ho. Drafts, review wale aur unpublished kabhi nahi.
- **Search address mein likhi jati hai** (`?q=react`). Is liye back button chalta hai aur link kisi ko bhej sakte hain.
- **Nishan saada text samjhe jate hain.** "C++" se C++ milta hai, aur koi khaas pattern bhej kar server ko susti mein nahi daal sakta.
- **Description search nahi hoti.** Lambi tehreer mein aam lafz har course mein mil jate hain.
- **Purani search ruk jati hai** jab nayi shuru ho, taake der se aane wala jawab naye ki jagah na le.
- **Rating ki jagah "No ratings yet" hai.** Reviews abhi bane nahi, is liye koi number nahi dikhaya.

## Abhi kya nahi hai

- Category, price, level aur rating ke filters AELP-18 mein aayenge.
- Card par click se course kholna AELP-19 mein aayega.
- Ghalat spelling theek nahi hoti. "raect" se React nahi milta.

## Chala kar dekhein

Pehle kam az kam ek course published hona chahiye (AELP-62). Phir `http://localhost:5173/courses` kholein aur search karein. Log out kar ke bhi dekhein.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Ibrahim)

Pichli story bhi Ibrahim ki thi, is liye naam wohi rahega. **1. Check karein:**

```powershell
cd D:\project_AELP
```

```powershell
git config user.name
```

`Ibrahim Sajid` aana chahiye.

**2. Dekhein kya commit hoga.** List mein `.env`, `uploads` ya `node_modules` nahi hona chahiye:

```powershell
git add .
```

```powershell
git status
```

**3. Commit aur push karein:**

```powershell
git commit -m "AELP-17 Search courses"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
