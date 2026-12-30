# Website ko live karna (AWS)

Is ke baad teacher ko ek URL de sakte hain, jaise `https://3-4-5-6.sslip.io`.

**Yeh repo public hai.** Password, API key, connection string ya server ki key file kabhi is file, chat ya screenshot mein na dalein. Neeche sirf un ke **naam** hain.

## Kaise chalta hai

| Hissa | Kahan |
| --- | --- |
| Website aur API, dono ek hi address par | AWS ka ek chhota Linux server (EC2), Docker ke andar |
| HTTPS (taala) | Caddy, usi server par. Certificate khud leta aur khud naya karta hai |
| Uploads: photos, covers, videos, files | Server ki disk par, Docker ke **volume** mein |
| Database | MongoDB Atlas, wahi cluster lekin **alag database naam** |
| Emails ke codes | Brevo (free, din mein 300 emails) |

Address `sslip.io` ka hai. Yeh muft hai aur is mein server ka IP likha hota hai, is liye domain khareedna zaroori nahi.

## 1. AWS: server banana

Server ki settings:

| Cheez | Kya |
| --- | --- |
| Region | Sydney (`ap-southeast-2`) |
| Server | EC2 `t3.small` (2 GB memory) |
| System | Ubuntu Server 24.04 LTS, 64-bit **x86** |
| Disk | 20 GiB `gp3`. Videos isi par rehti hain |
| Key pair | `skillloop-key`, `.pem` file |
| Security group | Port **22** sirf **My IP** se. **80** aur **443** sab ke liye. Aur kuch nahi |
| IP | Elastic IP, server ke sath juda hua, taake address na badle |

**`.pem` file server ki chaabi hai.** Isay project ke folder mein na rakhein aur kisi ko na bhejein. AWS yeh sirf ek dafa deta hai. Isay apne user folder ke `.ssh` folder mein rakhein.

Server se connect karna, laptop ke PowerShell mein (`ELASTIC_IP` ki jagah asli IP):

```powershell
ssh -i $HOME\.ssh\skillloop-key.pem ubuntu@ELASTIC_IP
```

Pehli dafa `yes` likhna hota hai. `ubuntu@` se shuru hone wali line aaye to aap server par hain. Wapas aane ke liye `exit`.

Connect na ho aur "timed out" aaye to aap ke internet ka IP badal gaya hai: security group mein port 22 par dobara **My IP** chunein.

## 2. Atlas: server ko ijazat

1. https://cloud.mongodb.com kholein aur apna project chunein.
2. **Network Access** mein **Add IP Address** se server ka pakka IP dalein.
3. List mein sirf do entries hon: server ka IP aur aap ke laptop ka IP. `0.0.0.0/0` ho to hata dein.

Connection string wohi hogi jo `server/.env` mein hai, sirf database ka naam alag hoga. Naam `.net/` aur `?` ke darmiyan hota hai aur **`skillloop-live`** hona chahiye:

```text
mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/skillloop-live?retryWrites=true&w=majority
```

Alag naam is liye ke laptop ka test data aur live data na milein. Database khud ban jata hai. **Live site shuru mein khali hogi,** laptop wale accounts wahan nahi honge.

## 3. Brevo: emails ke liye

1. https://www.brevo.com par free account banayein.
2. **Senders, Domains & Dedicated IPs > Senders > Add a sender**. Naam `SkillLoop` aur apni email likhein. Brevo us email par 6 digit ka code bhejega, woh wahan dalein.
3. https://app.brevo.com/settings/keys/api kholein, **Generate a new API key** dabayein, naam `aws` rakhein. Key **sirf ek dafa** dikhti hai. Is page ko khula rakhein.
4. Upar right mein apna naam > **Security > Authorized IPs** dekhein. **Block unknown IP addresses** chalu ho to server ka IP list mein dalein.

Yaad rakhein:

- **Email ke baghair Super admin bhi login nahi kar sakta,** kyunke login ka code email mein jata hai.
- Gmail jaisi free email chalti hai, lekin user ko bhejne wale ka address `@brevosend.com` nazar aata hai. Email **spam** mein ja sakti hai.
- Naye account ko Brevo kabhi pehle review karta hai. Tab tak emails nahi jatin.

## 4. Server tayar karna

Yeh commands **server** par chalti hain, laptop par nahi. Pehle server se connect karein (step 1). Phir ek ek kar ke:

```bash
git clone https://github.com/mianibrahim673/project_AELP.git
```

```bash
cd project_AELP
```

```bash
bash deploy/install.sh
```

Is mein kuch minute lagte hain. Aakhir mein "Ready" aana chahiye. Yeh Docker lagata hai aur 2 GB swap banata hai, taake chhoti memory mein bhi website ban sake.

## 5. Settings likhna

```bash
bash deploy/settings.sh
```

Yeh ek ek kar ke poochhta hai:

| Sawal | Kya dalna hai |
| --- | --- |
| Website name | Sirf Enter |
| Connection string of Atlas | Step 2 wali string, asli password ke sath |
| API key of Brevo | Step 3 wali key |
| Sender email | Woh email jo Brevo mein verify ki |

String aur key paste karte waqt **kuch nazar nahi aata,** yeh theek hai. Sab kuch server par `.env` file mein jata hai. `JWT_SECRET` khud banta hai. Aakhir mein aap ki site ka address likha aata hai.

## 6. Site chalana

```bash
bash deploy/update.sh
```

Pehli dafa kuch minute lagte hain. Phir logs dekhein:

```bash
sudo docker compose logs app
```

Yeh do lines aani chahiye:

```text
Server running on port 5000
Database connected
```

Ab apna `https://` address browser mein kholein. Pehli dafa certificate mein ek minute lag sakta hai.

## 7. Pehla Super admin

Aisi email chunein jis ka live site par account nahi hai. Gmail mein `@` se pehle `+staff` laga sakte hain. Server par, apni email aur naam likh kar:

```bash
sudo docker compose exec app node server/scripts/create-super-admin.js APNI_EMAIL APNA NAAM
```

1. `Database name: skillloop-live` aana chahiye.
2. Jo link aaye usay browser mein kholein aur password rakhein. Link kisi ko na dein.
3. `/staff/login` par login karein. Code email mein aata hai.
4. **Categories** mein Development aur Design banayein. In ke baghair course nahi ban sakta.

## 8. Check karein

- [ ] Home page par "Server is answering", aur address ke sath taala
- [ ] Sign up, email ka code aur login
- [ ] Kisi andar wale page par refresh, page wahi rahe
- [ ] Photo, cover aur ek video
- [ ] Logout
- [ ] Phone ke mobile data se bhi site khule
- [ ] AWS se server restart karein: 2 minute baad site khud wapas aaye aur video ab bhi chale

## Naya code live karna

Laptop se `main` par push karein, phir server par:

```bash
cd ~/project_AELP
```

```bash
bash deploy/update.sh
```

Uploads aur settings bachi rehti hain. Aakhir mein site chand second band hoti hai, is liye demo ke waqt na karein.

## Roz ke kaam

| Kaam | Command (server par, `project_AELP` folder mein) |
| --- | --- |
| Halat dekhna | `sudo docker compose ps` |
| Server ke logs | `sudo docker compose logs --tail 50 app` |
| HTTPS ke logs | `sudo docker compose logs --tail 50 caddy` |
| Dobara chalana | `sudo docker compose restart app` |
| Disk mein kitni jagah hai | `df -h /` |
| Settings badalna | `bash deploy/settings.sh`, phir `bash deploy/update.sh` |

**`docker compose down -v` kabhi na chalayein.** `-v` saari uploads mita deta hai.

Demo khatam ho jaye to AWS mein server aur Elastic IP dono band karna yaad rakhein, warna paise lagte rehte hain.

**Uploads ka koi backup nahi hai.** Photos, videos aur files sirf server ki disk par hain. Server ya disk mitai to woh hamesha ke liye gayi. Zaroori videos ki apni copy laptop par rakhein. Accounts aur courses Atlas mein hain.

## Masla aaye to

| Kya nazar aaye | Kya karein |
| --- | --- |
| Site khulti hi nahi | AWS mein ports 80 aur 443 dekhein, phir `sudo docker compose ps` |
| Browser "not secure" kahe | Caddy ke logs dekhein. Port 80 bhi khula hona chahiye, kyunke certificate us se milta hai |
| Logs mein "Database connection failed" | Atlas ka password aur Network Access dekhein. Server har 15 second baad khud dobara koshish karta hai |
| "We could not send the email" | Logs mein `Email not sent:` wali line dekhein. `401` ho to key ya Authorized IPs, `account_under_validation` ho to Brevo ka review |
| "Email is not set up on this server yet" | `bash deploy/settings.sh` dobara chalayein |
| `permission denied` Docker se | Command ke shuru mein `sudo` lagayein |
| "Killed" ya bohat slow build | `free -h` mein swap 2 GB hona chahiye. Na ho to `bash deploy/install.sh` |

Logs ka screenshot bhejne se pehle dekh lein ke us mein koi password, link ya code na ho.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Website aur server ka image | `Dockerfile`, `.dockerignore` |
| App, Caddy aur volumes | `docker-compose.yml` |
| HTTPS aur upload ki had | `deploy/Caddyfile` |
| Server ke scripts | `deploy/install.sh`, `deploy/settings.sh`, `deploy/update.sh` |
| Website ko API ke address se dikhana | `server/src/services/website.js` |
| Proxy aur security headers | `server/src/config/security.js`, `server/src/app.js` |
| Emails | `server/src/services/mailer.js` |
| Database ki dobara koshish, saaf band hona | `server/src/server.js` |
| Tests | `server/test/live.test.js`, `server/test/mailer.test.js` |

## Yeh aise kyun banaya

- **Ek hi address:** login ki cookie sirf usi site par jati hai jis ne di (`SameSite`). Website aur API alag addresses par hote to login nahi chalta.
- **Sirf Caddy bahar se nazar aata hai.** App ka apna port internet par khula nahi.
- **`X-Forwarded-For`:** server ko har request Caddy se milti hai, is liye visitor ka asli IP is header mein hota hai. Koi is mein jhoota IP likh de to Caddy usay hata deta hai, warna login ki had se bacha ja sakta tha.
- **App sirf ek:** class ke reminders isi ke andar chalte hain.
- **App root nahi hai:** container mein app `node` user se chalti hai, is liye app mein ghalti ho to bhi nuqsan kam hota hai.
- **Volume:** har naye version par container naya banta hai. Uploads volume mein hain, is liye bachti hain.
- **Email fail ho to account nahi banta,** taake user usi email se dobara koshish kar sake.

## Docs

[Caddy: reverse_proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy), [Caddy: request_body](https://caddyserver.com/docs/caddyfile/directives/request_body), [sslip.io](https://sslip.io), [Brevo email API](https://developers.brevo.com/reference/sendtransacemail), [Brevo Authorized IPs](https://developers.brevo.com/docs/ip-security), [Brevo sender](https://help.brevo.com/hc/en-us/articles/208836149-Create-a-new-sender-From-name-and-From-email)
