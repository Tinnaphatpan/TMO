# TMO Grading Queue — ระบบจัดการคิวตรวจข้อสอบคณิตศาสตร์โอลิมปิก

ระบบจัดการคิวตรวจข้อสอบสำหรับการแข่งขันคณิตศาสตร์โอลิมปิกระดับชาติ (Thailand Mathematical Olympiad - TMO) ครอบคลุมการหมุนเวียนตรวจข้อสอบ 16 ศูนย์สอบ × 5 ข้อสอบ พร้อมระบบขอแก้ไขคะแนน การอนุมัติใบคะแนน ลงนามอิเล็กทรอนิกส์ (E-Signature) ระบบตรวจสอบย้อนหลัง (Audit Trail รายบุคคล) หน้าจอพิธีประกาศผลรางวัลผู้ชนะ 3 อันดับแรกด้วยแอนิเมชัน Lottie & Motion (`/admin/winners`) และการสร้างเอกสาร PDF อัตโนมัติ

> 📖 **เอกสารสถาปัตยกรรมและคู่มือระบบ**: ดูข้อกำหนดฉบับเต็มที่ [SPEC.md](SPEC.md) เอกสาร API/Workflows ที่ [apps/api/docs/](apps/api/docs/) และคู่มือขึ้นระบบ Cloud บน Microsoft Azure ที่ [infra/azure/README.md](infra/azure/README.md)

---

## โครงสร้างโปรเจกต์ (Monorepo Structure)

- **`apps/web/`**: Next.js 16 (App Router, `output: "standalone"`), React 19, TypeScript, Tailwind v4 **3-Tier Design System** (`styles/tokens.css`, `components/ui`, `components/patterns`, `components/domain`), BFF Proxy (รวมทั้ง REST และ SSE Stream `/api/bff/queue/stream`)
- **`apps/api/`**: NestJS 11 Clean Architecture แยก `core/` และ **6 Bounded Contexts** (`identity`, `roster`, `queue`, `grading`, `approval`, `reporting`), Raw Parameterized SQL (`mssql`), Subscriber-Aware `ROWVERSION` Realtime Stream, รองรับทั้ง Local Disk และ **Azure Blob Storage**
- **`packages/contracts/`**: แพ็กเกจ `@tmo/contracts` แชร์ TypeScript Types, Roles, Statuses และ Audit Taxonomy ร่วมกันระหว่าง API และ Web
- **`infra/`**: สคริปต์ฐานข้อมูล (`infra/scripts/start-database.ps1`) และคู่มือ Deploy บน Microsoft Azure (`infra/azure/README.md`)
- **`tools/`**: เก็บสคริปต์งานวิจัย สไลด์ และไฟล์นอกระบบหลักแยกออกจาก Production Code

---

## การเริ่มต้นใช้งานด่วน (Quick Start)

### 1. เปิดเซอร์วิสฐานข้อมูล SQL Server (Local Dev)
รันสคริปต์ด้วยสิทธิ์ Administrator:
```powershell
.\infra\scripts\start-database.ps1
```

### 2. รัน Migrations และ Seed ข้อมูลตัวอย่าง
```bash
npm run db:check     # ตรวจสอบการเชื่อมต่อตาม apps/api/.env
npm run db:migrate   # รันสคริปต์ SQL Migrations (001 ถึง 006)
npm run db:seed      # ใส่ข้อมูลตัวอย่าง (16 ศูนย์, บัญชีผู้ใช้, คิว)
```

### 3. รันระบบ (Development Mode)

เปิด 2 Terminal จาก Root ของโปรเจกต์:

**Terminal 1 — Backend API (`http://localhost:4000`):**
```bash
npm run dev:api
```

**Terminal 2 — Frontend + BFF (`http://localhost:3000`):**
```bash
npm run dev:web
```

---

## บัญชีผู้ใช้สำหรับการทดสอบ (Default Seed Accounts)

| บัญชีผู้ใช้ (Username) | รหัสผ่าน (Password) | บทบาท (Role) | สิทธิ์ / ศูนย์สอบ |
|---|---|---|---|
| `admin` | `password123` | `ADMIN` | สิทธิ์สูงสุด ดูแลระบบ อนุมัติแทน และดู Audit Trail รายบุคคล |
| `committee1` | `password123` | `COMMITTEE` | กรรมการตรวจข้อสอบข้อ 1 |
| `committee2` | `password123` | `COMMITTEE` | กรรมการตรวจข้อสอบข้อ 2 |
| `staff1` | `password123` | `STAFF` | เจ้าหน้าที่ช่วยจัดการคิวและบันทึกคะแนน |
| `teamleader1` | `password123` | `TEAM_LEADER` | หัวหน้าทีมประจำศูนย์สอบที่ 1 (อนุมัติใบคะแนนและลงนาม PDF) |
