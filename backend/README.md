# MeqaFlix

Node.js 22.13 və ya daha yeni versiya tələb olunur. Əmrləri layihənin əsas qovluğunda icra edin.

```powershell
npm --prefix backend install
npm --prefix frontend install
powershell -ExecutionPolicy Bypass -File backend/scripts/start-mongo.ps1
npm --prefix frontend run build
npm --prefix backend start
```

Tətbiq və API eyni ünvanda açılır. Lokal standart ünvan http://localhost:5000 ünvanıdır. Frontend üzərində işləyərkən ikinci terminalda `npm --prefix frontend run dev` işlədin.

Yeni mühitdə `backend/.env.example` faylını `backend/.env` kimi köçürün. `MONGODB_URI` və ən azı 32 baytlıq təsadüfi `JWT_SECRET` təyin edin. Admin yaratmaq və ya onun şifrəsini yeniləmək üçün `ADMIN_EMAIL` və `ADMIN_PASSWORD` təyin edib `npm --prefix backend run admin` işlədin. Köhnə SQLite məlumatlarını köçürmək üçün `npm --prefix backend run db:import` işlədin. Mənbə faylı qorunur. Köhnə admin hesabları şifrə yenilənənədək deaktiv qalır.

Production mühitində Express həm Vite build-ini, həm də API-ni təqdim edir. HTTPS istifadə edin. `CLIENT_URL` saytın tam HTTPS origin-i, `MONGODB_URI` isə production MongoDB bağlantısı olmalıdır. Ayrı frontend hostu istifadə edilirsə, eyni sayt daxilində `VITE_API_URL` təyin edin və frontend hostunda daxili səhifələri `index.html` faylına yönləndirin.

Kataloq məlumatları Cinemeta-dan, təsvirlər Metahub və provayderin göstərdiyi mənbələrdən gəlir. Uyğun kataloq xidmətinin ünvanı `CINEMETA_BASE_URL` ilə dəyişdirilə bilər. OMDb məlumatlarını da almaq üçün serverdə `OMDB_API_KEY` təyin edin. Production mühitində standart mənbə OMDb-dir və OMDB_API_KEY tələb olunur. NODE_ENV=production təyin edin. Kataloq səhifələri OMDb-də yoxlanılmış film və serial seçimlərini janr üzrə süzgəcdən keçirir və hər səhifədə 18-dək nəticə göstərir. Axtarış bütün OMDb bazasında aparılır. Lokal mühitdə bu rejimi CATALOG_PROVIDER=omdb ilə seçmək mümkündür. İcazəli, uyğun alternativ mənbə üçün CATALOG_PROVIDER=cinemeta və CINEMETA_BASE_URL təyin edilə bilər.

Yoxlamalar üçün `npm --prefix frontend run typecheck`, `npm --prefix frontend run lint`, `npm --prefix frontend run build` və `npm --prefix backend test` işlədin. Backend testləri ayrıca müvəqqəti lokal MongoDB bazasından istifadə edir.
