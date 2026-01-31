# Lynk Hub

Production-ready community platform for Myanmar youth. Django (social), Spring Boot (finance), React (frontend).

## Quick Start

### 1. Django (Social & Content)

```bash
cd backend
python -m venv venv
.\venv\Scripts\activate  # Windows
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_lynkhub   # 10 communities, 5 courses, 5 skill badges
python manage.py runserver
```

API: http://localhost:8000/api/  
Root: `{"status": "Lynk Hub API is Running"}`

**Superuser**: `python manage.py createsuperuser`  
**Seed users**: creator@lynkhub.com / creator123

### 2. Spring Boot (Lynk Hub Finance)

```bash
cd marketplace-service
python setup_gradle_wrapper.py  # First time
.\gradlew.bat bootRun
```

API: http://localhost:8082/api/  
Auto-seeds 5 job postings with required skill badges.

### 3. React Frontend

```bash
cd frontend
npm install
npm run dev
```

http://localhost:5173/

Create `frontend/.env`:
```
VITE_DJANGO_URL=http://localhost:8000/api
VITE_MARKETPLACE_URL=http://localhost:8082/api
```

## Features

### Auth (SimpleJWT)
- **Role selector**: Member or Creator during signup
- **Validation**: Email format, password strength (8+ chars, upper, lower, number)
- **Redirects**: Members → Communities/Feed, Creators → Dashboard

### Django
- User roles: MEMBER, COMMUNITY_OWNER, MODERATOR
- Communities: entry_fee, category (TECH, CREATIVE, BUSINESS)
- **Transaction verification**: Join paid community verifies `transaction_id` with Spring Boot before access

### Spring Boot (lynkhub-finance)
- 10% commission (Creator receives 90%)
- Tables use `fin_` prefix for shared MySQL
- Job postings require skill badges (verified via Django API)

### React
- **Payment modal**: 402 flow triggers modal for paid community join
- **Jobs**: Checks user skill badges via Django before allowing apply
- **Dashboard**: Real wallet balance from Spring Boot
