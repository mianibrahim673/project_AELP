# AELP-79: Live class ki recording

**Story:** Instructor class ki recording upload karta hai, taake students baad mein dekh saken.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

**Instructor**
1. Class ko Google Meet ya Zoom mein record karta hai aur video apne computer par download karta hai.
2. "Live classes", phir **"Recordings"** kholta hai.
3. Guzri hui class chunta hai aur MP4 file deta hai.
4. "Watch" se video dekhta hai. Theek ho to **"Share with enrolled students"** on karta hai.

**Student**
1. Course ke page par "Class recordings" mein "Watch" dabata hai.
2. Class ke page par video chalti hai.

## Rules

| Cheez | Rule |
| --- | --- |
| File | Sirf MP4, 500 MB tak |
| Ek instructor ki sab recordings | 5000 MB tak |
| Ek class | Ek recording. Nayi ke liye pehle purani hatayein |
| Kab | Class khatam hone ke baad |
| Upload ke baad | Sirf instructor dekh sakta hai, jab tak share na kare |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Instructor ki API | `server/src/controllers/recordingController.js` |
| Student ki API | `server/src/controllers/classRoomController.js` |
| Recording ka model | `server/src/models/LiveClass.js` |
| Video bhejna | `server/src/controllers/courseFiles.js` |
| Limits | `server/src/config/liveClasses.js` |
| Instructor ka page | `web/src/pages/InstructorRecordings.jsx` |
| Student ka page | `web/src/pages/StudentClass.jsx` |
| Tests | `server/test/recording.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/instructor/live-classes/recordings` | Recordings, aur classes jin ki recording nahi |
| `PUT /api/instructor/live-classes/:id/recording` | Upload |
| `GET /api/instructor/live-classes/:id/recording` | Apni video dekhna |
| `PUT /api/instructor/live-classes/:id/recording/shared` | Share on ya off |
| `DELETE /api/instructor/live-classes/:id/recording` | Hatana |
| `GET /api/student/classes/:id/recording` | Shared video dekhna |

## Yeh aise kyun banaya

- **Video private folder mein hai.** Us ka koi khula link nahi. Har dafa server dekhta hai ke student enrolled hai aur video shared hai.
- **Lessons wala hi code use hua:** file ko tukron mein save karna, asli MP4 ka check, aur video mein aage peeche jana.
- **Upload ke baad share khud on nahi hota.** Instructor pehle dekh le ke video mein koi private baat to nahi.
- **Do uploads ek sath hon** to ek hi save hoti hai, doosri file mita di jati hai.
- **Draft course delete ho** to us ki recordings bhi disk se mit jati hain.

## Abhi kya nahi hai

- Website khud class record nahi karti.
- Figma mein likha hai ke har class ki recording zaroori hai aur na ho to payment rukti hai. Yeh rule nahi banaya.
- Recording ko admin check nahi karta, jaise live class ko bhi nahi karta.
- Jo student video dekh sakta hai, woh use save bhi kar sakta hai.

## Chala kar dekhein

1. Instructor se koi guzri hui class kholein: "Live classes", phir "Recordings".
2. Choti si MP4 upload karein aur "Watch" dabayein.
3. Enrolled student se course kholein. Recording abhi nahi dikhni chahiye.
4. Instructor se share on karein aur student ka page reload karein. Ab "Class recordings" aana chahiye.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Abdul Baqi)

Pichli story bhi Abdul Baqi ki thi, is liye naam badalne ki zaroorat nahi.

**1. Naam check karein.** Jawab `Abdul Baqi` hona chahiye:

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
git commit -m "AELP-79 Recordings of live classes"
```

```powershell
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.
