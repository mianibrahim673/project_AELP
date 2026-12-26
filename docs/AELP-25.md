# AELP-25: Live class join karna

**Story:** As a student, I want to join live classes so that I can learn directly from an instructor.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## Pehle se kya bana hua tha

Instructor live class bana sakta tha. Student ko course ke page par meeting ka link hamesha nazar aata tha (AELP-21).

## Is story mein kya naya hai

1. Course ke page par "Live classes" mein **"Open class"** se class ka apna page khulta hai.
2. Page batata hai ke class kab hai aur kab se join kar sakte hain.
3. Class se **15 minute pehle** "Join class" ka button khud aa jata hai. Page reload nahi karna parta.
4. Button dabane se meeting (Google Meet ya Zoom) naye tab mein khulti hai.
5. Class khatam hone par button chala jata hai.

Server yaad rakhta hai ke student ne pehli dafa kab join kiya. Yeh attendance (AELP-78) mein kaam aayega.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Class ka page aur link dena | `server/src/controllers/classRoomController.js` |
| Kis ne kab join kiya | `server/src/models/Attendance.js` |
| 15 minute ki setting | `server/src/config/liveClasses.js` |
| Student ka page | `web/src/pages/StudentClass.jsx` |
| Naya tab kholna | `web/src/lib/openTab.js` |
| Tests | `server/test/classRoom.test.js` |

## API

Login, student ka role aur course mein enrollment zaroori hai.

| Request | Kaam |
| --- | --- |
| `GET /api/student/classes/:id` | Class ki maloomat, link ke baghair |
| `POST /api/student/classes/:id/join` | Link dena aur join ka waqt save karna |

## Yeh aise kyun banaya

- **Link sirf join karne par milta hai.** Pehle woh course ke page ke sath hi aa jata tha, is liye koi use pehle se nikaal kar bhej sakta tha.
- **Waqt server dekhta hai.** Student apne computer ki ghari aage kar de to bhi server link nahi deta.
- **Join ka sirf pehla waqt save hota hai.** Dobara join karne se woh nahi badalta. Database mein unique index hai, is liye das clicks se bhi ek hi record banta hai.
- **Class ka waqt badle ya class cancel ho to purane join mit jate hain,** kyunke log purane waqt par aaye the.
- **Jo enrolled nahi, us ke liye class hai hi nahi** (404).

## Abhi kya nahi hai

- Video call hamari website ke andar nahi chalti. Woh Google Meet ya Zoom par hoti hai.
- Jis ke paas link aa gaya, woh use kisi ko bhej sakta hai. Is se bachne ke liye instructor Meet ya Zoom mein "waiting room" on rakhe.
- Class ke dauran sawal poochna AELP-27 mein aayega.

## Chala kar dekhein

1. Instructor se aaj ki class banayein jo 10 minute baad shuru ho, asli Google Meet link ke sath.
2. Enrolled student se course kholein, "Open class" dabayein, phir "Join class".
3. Kal ki class kholein. Button ki jagah likha hona chahiye ke kab se join kar sakte hain.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Abdul Baqi)

**1. Naam badlein.** Pichli story Ibrahim ki thi:

```powershell
cd D:\project_AELP
```

```powershell
git config user.name "Abdul Baqi"
```

```powershell
git config user.email "ABDUL_BAQI_KI_GITHUB_EMAIL"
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
git commit -m "AELP-25 Join a live class"
```

```powershell
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.
