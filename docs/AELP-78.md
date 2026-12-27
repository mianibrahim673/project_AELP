# AELP-78: Live class ki attendance

**Story:** Instructor dekh sakta hai ke live class mein kaun aaya, kaun late tha aur kaun nahi aaya.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Instructor "Live classes" mein class ke sath "Attendance" dabata hai. Yeh link class se 15 minute pehle aata hai aur baad mein bhi rehta hai.
2. Upar teen number hain: Joined, Late aur Absent.
3. Neeche har student ka naam, join ka waqt aur status hai.
4. "Export CSV" se yehi list file mein milti hai, jo Excel mein khulti hai.

## Status ka matlab

| Status | Kab |
| --- | --- |
| Present | Shuru hone se pehle, ya shuru hone ke 10 minute ke andar join kiya |
| Late | 10 minute ke baad join kiya |
| Absent | Class khatam ho gayi aur join nahi kiya |
| Not joined yet | Class abhi khatam nahi hui aur join nahi kiya |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Status nikalna | `server/src/services/attendance.js` |
| API aur CSV | `server/src/controllers/attendanceController.js` |
| CSV ko mehfooz likhna | `server/src/utils/csv.js` |
| 10 minute ki setting | `server/src/config/liveClasses.js` |
| Page | `web/src/pages/InstructorAttendance.jsx` |
| Tests | `server/test/classRoom.test.js` |

## API

Dono sirf us instructor ke liye hain jis ki class hai.

| Request | Kaam |
| --- | --- |
| `GET /api/instructor/live-classes/:id/attendance` | Students ki list |
| `GET /api/instructor/live-classes/:id/attendance.csv` | Wohi list, file mein |

## Yeh aise kyun banaya

- **Attendance "Join class" ke pehle click se banti hai** (AELP-25). Meeting Google Meet ya Zoom par hoti hai, is liye website ko nahi pata ke student kab gaya. Figma mein "Left" aur "Time" bhi the. Woh nahi banaye, kyunke woh number jhoote hote.
- **Status database mein save nahi hota.** Sirf join ka waqt save hai, aur status har dafa us se nikalta hai.
- **Jo class shuru hone ke baad enroll hua, woh Absent nahi hota.** Join kar le to list mein aata hai.
- **CSV mein formula nahi chalta.** Koi apna naam `=1+1` rakhe to Excel use formula samajhta hai. Is liye aise naam ke aage `'` lagta hai.
- **Student ki email na page par hai, na file mein.**

## Abhi kya nahi hai

- Student meeting mein kitni der raha.
- Instructor attendance ko haath se nahi badal sakta. Koi seedha meeting ke link se aaye to Absent dikhega.
- AELP-25 se pehle jo classes ho chuki hain, un mein sab Absent dikhenge, kyunke tab join save nahi hota tha.
- "Past classes" mein sirf aakhri 20 classes nazar aati hain.

## Chala kar dekhein

1. Instructor se abhi shuru hone wali class banayein.
2. Enrolled student se "Join class" dabayein.
3. Instructor se "Live classes", phir "Attendance" kholein. Student ka naam aur waqt nazar aana chahiye.
4. "Export CSV" dabayein aur file Excel mein kholein.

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
git commit -m "AELP-78 Attendance of a live class"
```

```powershell
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.
