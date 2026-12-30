# Website ko live karna (Render)

Is ke baad teacher ko ek URL de sakte hain, jaise `https://project-aelp.onrender.com`.

**Yeh repo public hai.** Password, API key ya connection string kabhi is file, chat ya screenshot mein na dalein. Neeche sirf un ke **naam** hain.

## Kaise chalta hai

| Hissa | Kahan |
| --- | --- |
| Website aur API, dono ek hi address par | Render (free) |
| Database | MongoDB Atlas, wahi cluster lekin **alag database naam** |
| Emails ke codes | Brevo (free, din mein 300 emails) |

Free plan ki baatein:

- 15 minute koi na aaye to site so jati hai. Agla visitor taqreeban ek minute intezar karta hai.
- **Site ke sone, restart hone ya naye push par uploaded files mit jati hain:** photos, covers, videos, resources. Accounts aur courses Atlas mein rehte hain. Gum file ki jagah website saaf paigham dikhati hai.
- Poore mahine mein kul 750 ghante milte hain. Ek site ke liye kaafi hain.

## 1. Atlas: naya password

Purana password ek screenshot mein aa chuka hai, is liye pehle yeh karein.

1. https://cloud.mongodb.com kholein aur apna project chunein.
2. Left menu mein **Database Access** (ya **Security > Database & Network Access**) kholein.
3. Apne database user ke samne **Edit** dabayein, phir **Edit Password**.
4. **Autogenerate Secure Password** dabayein, **Copy** karein, phir **Update User**.
5. VS Code mein `server/.env` kholein. `MONGO_URI` mein `:` aur `@` ke darmiyan purane password ki jagah naya paste karein.
6. Usi file mein `JWT_SECRET` bhi badlein. Naya text banane ke liye:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

7. File save karein, server dobara chalayein. "Database connected" aana chahiye. Phir `.env` band kar dein.

## 2. Atlas: Render ko ijazat

1. **Network Access** kholein, phir **Add IP Address**.
2. **Allow Access from Anywhere** (`0.0.0.0/0`) chunein, phir **Confirm**.

Is ka matlab: ab koi bhi address database tak pohanch kar password aazma sakta hai, is liye step 1 zaroori hai. Ziada mehfooz tareeqa: deploy ke baad Render ki service mein **Connect > Outbound** se IP ranges le kar sirf woh, aur apne laptop ka IP, Atlas mein rakhein.

## 3. Atlas: live site ki connection string

`server/.env` wali string hi use hogi, sirf database ka naam alag hoga. Naam `.net/` aur `?` ke darmiyan hota hai:

```text
mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/skillloop-live?retryWrites=true&w=majority
```

Alag naam is liye ke laptop ka test data aur live data na milein. Files bhi alag jagah hoti hain, to mila hua data gum files dikhata. Database khud ban jata hai. **Live site shuru mein khali hogi,** laptop wale accounts wahan nahi honge.

## 4. Brevo: emails ke liye

1. https://www.brevo.com par free account banayein.
2. **Senders, Domains & Dedicated IPs > Senders > Add a sender**. Naam `SkillLoop` aur apni email likhein. Brevo us email par 6 digit ka code bhejega, woh wahan dalein.
3. https://app.brevo.com/settings/keys/api kholein, **Generate a new API key** dabayein, naam `render` rakhein. Key **sirf ek dafa** dikhti hai. Is page ko khula rakhein.
4. Upar right mein apna naam > **Security > Authorized IPs** dekhein. **Block unknown IP addresses** band hona chahiye, kyunke Render ka IP badalta rehta hai.

Yaad rakhein:

- Gmail jaisi free email chalti hai, lekin user ko bhejne wale ka address `@brevosend.com` nazar aata hai. Email **spam** mein ja sakti hai.
- Naye account ko Brevo kabhi pehle review karta hai. Tab tak emails nahi jatin.

## 5. Render: site banana

1. https://render.com par **Sign up with GitHub** se `mianibrahim673` ke sath account banayein.
2. **New > Blueprint** dabayein.
3. `project_AELP` ke samne **Connect** dabayein. Repo na dikhe to GitHub ko us repo ki ijazat dein.
4. Blueprint ka koi naam rakhein, branch `main`. Render `render.yaml` khud parh leta hai.
5. Yeh values mangega:

| Naam | Kya dalna hai |
| --- | --- |
| `MONGO_URI` | Step 3 wali string, asli password ke sath |
| `BREVO_API_KEY` | Step 4 wali key |
| `MAIL_FROM` | Woh email jo Brevo mein verify ki |

`JWT_SECRET` Render khud banata hai. `NODE_ENV` aur `MAIL_FROM_NAME` pehle se likhe hain.

6. Plan **Free** hona chahiye. Phir **Deploy Blueprint** dabayein.
7. **Logs** mein yeh do lines aani chahiye:

```text
Server running on port 10000
Database connected
```

8. Upar site ka address milega. Naam pehle se liya hua ho to Render aakhir mein kuch huroof laga deta hai.

## 6. Live site ka Super admin

1. Aisi email chunein jis ka live site par account nahi hai. Gmail mein `@` se pehle `+staff` laga sakte hain.
2. Laptop par, apni email, naam aur live site ka address likh kar:

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd run create-super-admin -- APNI_EMAIL APNA NAAM --live=https://LIVE_SITE_KA_ADDRESS
```

3. Script connection string mangegi. Step 3 wali string paste kar ke Enter dabayein. **Woh nazar nahi aayegi,** yeh theek hai. Is tarah password terminal ki history ya kisi file mein nahi jata.
4. `Database name: skillloop-live` aana chahiye. Kuch aur aaye to string mein naam ghalat hai.
5. Jo link aaye usay browser mein kholein aur password rakhein. Phir live site ke `/staff/login` par login karein aur **Categories** se Development aur Design banayein. In ke baghair course nahi ban sakta.

## 7. Check karein

- [ ] Home page par "Server is answering"
- [ ] Sign up, email ka code aur login
- [ ] Kisi andar wale page par refresh, page wahi rahe
- [ ] Photo, cover aur ek **chhoti** video (20 MB tak)
- [ ] Logout
- [ ] Phone ke mobile data se bhi site khule

## Teacher ko dikhane se pehle

1. **10 minute pehle site khol lein,** taake woh jaag jaye. So rahi ho to Render ka loading page aata hai, ruk jayein.
2. Demo ki photos aur video **usi waqt** upload karein.
3. Demo ke din `main` par push na karein. Har push se naya deploy hota hai aur files mit jati hain.
4. Demo ke dauran site khuli rakhein.

## Masla aaye to

| Kya nazar aaye | Kya karein |
| --- | --- |
| Logs mein "Database connection failed" | Atlas ka password aur Network Access dekhein. Server har 15 second baad khud dobara koshish karta hai |
| "We could not send the email" | Logs mein `Email not sent:` wali line dekhein. `401` ho to key ya Authorized IPs, `account_under_validation` ho to Brevo ka review |
| "Email is not set up on this server yet" | `BREVO_API_KEY` ya `MAIL_FROM` khali hai |
| "Login is not set up on this server yet" | `JWT_SECRET` khali ya chhota hai |
| Deploy "failed" | Logs ki aakhri 20 lines ka screenshot bhejein, us mein koi password na ho |

Values badalni hon to Render mein service > **Environment**.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Render ki settings | `render.yaml`, `.node-version`, `package.json` |
| Website ko API ke address se dikhana | `server/src/services/website.js` |
| Proxies aur security headers | `server/src/config/security.js`, `server/src/app.js` |
| Emails | `server/src/services/mailer.js` |
| Database ki dobara koshish, saaf band hona | `server/src/server.js` |
| Gum files ka fallback | `web/src/components/StoredImage.jsx`, `DownloadLink.jsx`, `LessonVideo.jsx` |
| Tests | `server/test/live.test.js`, `server/test/mailer.test.js` |

## Yeh aise kyun banaya

- **Ek hi address:** login ki cookie sirf usi site par jati hai jis ne di (`SameSite=Lax`). Website aur API alag addresses par hote to login nahi chalta.
- **`X-Forwarded-For`:** Render par har request proxies se guzarti hai, is liye visitor ka asli IP is header mein hota hai. Koi is mein jhoota IP likh de to bhi server usay nahi manta, warna login ki had se bacha ja sakta tha.
- **SMTP nahi, HTTPS:** Render ka free plan SMTP ke ports band rakhta hai.
- **Email fail ho to account nahi banta,** taake user usi email se dobara koshish kar sake.
- **"Forgot password" email ka nateeja nahi batata,** warna pata chal jata ke kis email ka account hai.

## Docs

[Render free plan](https://render.com/docs/free), [Render Blueprint](https://render.com/docs/blueprint-spec), [Render outbound IPs](https://render.com/docs/outbound-ip-addresses.md), [Brevo email API](https://developers.brevo.com/reference/sendtransacemail), [Brevo Authorized IPs](https://developers.brevo.com/docs/ip-security), [Brevo sender](https://help.brevo.com/hc/en-us/articles/208836149-Create-a-new-sender-From-name-and-From-email)
