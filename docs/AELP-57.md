# AELP-57: Course ke video lessons

**Story:** As an instructor, I want to upload recorded lessons so that students can learn at their own pace.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Instructor apna draft kholta hai aur "Next: lessons" (step 2) dabata hai.
2. "Add section" se section banata hai, jaise "Getting started".
3. MP4 video chunta ya drop karta hai, title likhta hai aur "Add lesson and upload" dabata hai. Percent nazar aata hai aur "Cancel" bhi ho sakta hai.
4. Lesson par "Edit" dabane se right side par video chalti hai aur title, section, tareekh aur "Free preview" badalte hain. "Save draft" se save hota hai.
5. Lessons ki tarteeb handle se drag kar ke, ya up aur down arrows se badalti hai. Sections ki tarteeb arrows se badalti hai.
6. Har lesson mein video ho aur baqi steps bhi mukammal hon to step 4 mein "Submit for review" khul jata hai.

## Rules

| Cheez | Rule |
| --- | --- |
| Video | Sirf MP4, 500 MB tak |
| Ek course | 20 sections, 50 lessons aur kul 5000 MB video tak |
| Submit | Kam az kam ek lesson, aur har lesson mein video |
| Section hatana | Sirf khali section. Us ki resources "Whole course" mein chali jati hain |
| Review ke dauran | Sirf video dekhna. Har tabdeeli band |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Hadein | `server/src/config/courses.js` |
| Section aur lesson ka record, course ke andar | `server/src/models/Course.js` |
| Sections, lessons, tarteeb, upload, video chalana | `server/src/controllers/lessonController.js` |
| Form ke checks | `server/src/validators/lesson.js` |
| Upload ke naam aur size ka check (resources ke sath mushtarka) | `server/src/validators/upload.js` |
| MP4 ke andar ka check aur lambai | `server/src/services/videoFile.js` |
| Step 2 ka page | `web/src/pages/CourseLessons.jsx` |
| Page ke hisse | `web/src/components/LessonSection.jsx`, `NewLesson.jsx`, `LessonVideo.jsx`, `SectionDialog.jsx` |
| Tests | `server/test/lesson.test.js` |

`services/lessons.js` hata di gayi. Us mein lessons ki ginti hamesha 0 thi, ab asli ginti `courseReadiness.js` mein hai.

## API

Sab ke shuru mein `/api/instructor/courses/:id` hai.

| Request | Kaam |
| --- | --- |
| `POST /sections` | Section banana |
| `PUT /sections/:sectionId`, `DELETE /sections/:sectionId` | Naam badalna, hatana |
| `PUT /outline` | Sections aur lessons ki poori tarteeb |
| `POST /lessons` | Lesson banana, abhi video ke baghair |
| `PUT /lessons/:lessonId`, `DELETE /lessons/:lessonId` | Badalna, hatana |
| `PUT /lessons/:lessonId/video` | Video upload karna ya badalna |
| `GET /lessons/:lessonId/video` | Video chalana |

## Yeh aise kyun banaya

- **Pehle lesson, phir video.** Upload fail ho to title nahi jata, sirf video dobara chunni parti hai.
- **Video private hai.** Us ka koi khula address nahi. Har dafa server dekhta hai ke course isi instructor ka hai.
- **Range requests:** browser video ka sirf woh tukra mangta hai jo chahiye (jawab `206`). Is liye user beech mein se bhi chala sakta hai.
- **Video tukron mein disk par likhi jati hai,** poori memory mein nahi aati. Test 200 MB ki file se yeh dekhta hai.
- **Naam kaafi nahi.** MP4 chhote "boxes" se banti hai. Server un ke naam parh kar dekhta hai ke video poori hai aur us mein tasveer hai. Lambai bhi wahin se milti hai, is liye koi nayi library nahi lagi.
- **Purani video tab hatti hai jab nayi mukammal ho.** Nayi kharab ho to purani rehti hai.
- **Tarteeb ke sath poori list jati hai.** Kisi doosri window mein lesson bana ya hata ho to server purani list qabool nahi karta, warna lesson gum ho sakta tha.
- **Arrows bhi hain,** kyunke sirf keyboard wala user drag nahi kar sakta.
- **500 MB, 2 GB nahi.** Figma mein 2 GB hai, lekin server ki disk aur aam internet ke liye woh bohat zyada hai. Badalna ho to `config/courses.js` mein ek number hai.

## Abhi kya nahi hai

- Quiz aur AI notes is sprint mein nahi hain, is liye un ke buttons bhi nahi hain.
- "Free preview" aur "Available from" sirf save hote hain, kyunke students abhi course khol nahi sakte.
- Video ki quality ya size website khud kam nahi karti.
- MP4 ke andar H.265 ho to kuch browsers usay nahi chalate. Tab page H.264 mein save karne ko kehta hai.
- Upload ruk jaye to shuru se karna parta hai. Page band karne se upload ruk jata hai.
- Upload ke dauran server achanak band ho jaye to `.part` file disk par reh sakti hai.

## Figma se farq (screen 038)

- "MP4 up to 2 GB" ki jagah 500 MB.
- "Add quiz", quiz ki row aur "Create AI notes" nahi hain.
- Drag ke sath arrows bhi hain. Har section mein "Rename" aur "Remove", aur neeche "Add section" hai.
- "Lesson settings" mein video, title, section aur tareekh bhi hain, taake lesson baad mein badla ja sake.
- Right column 320 ki jagah 340 chaura hai, jaise baqi steps mein.

## Chala kar dekhein

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

Server aur website chal rahe hon to instructor account se login karein, "Courses" se draft kholein aur "Next: lessons" dabayein.

## Commit aur push (Ibrahim Sajid)

**1. Naam check karein.** `Ibrahim Sajid` aana chahiye:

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
git commit -m "AELP-57 Add recorded lessons"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.

Yeh Sprint 1 ki aakhri story hai.
