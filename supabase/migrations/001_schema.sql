create extension if not exists pgcrypto;
create type user_role as enum ('customer','admin','staff');

create table profiles(id uuid primary key references auth.users on delete cascade,
 full_name text, mobile text, role user_role not null default 'customer', created_at timestamptz default now());
create table test_categories(id uuid primary key default gen_random_uuid(), name text unique not null, created_at timestamptz default now());
create table laboratories(id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null,
 address text, location text, phone text, description text, accreditation_info text, -- only admin-verified text
 home_collection boolean default true, lab_visit boolean default true,
 is_active boolean default true, is_demo boolean default false, archived_at timestamptz, created_at timestamptz default now());
create table diagnostic_tests(id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null,
 category_id uuid references test_categories, description text, preparation text, sample_type text,
 is_active boolean default true, archived_at timestamptz, created_at timestamptz default now());
create table lab_test_offerings(id uuid primary key default gen_random_uuid(),
 lab_id uuid not null references laboratories on delete cascade, test_id uuid not null references diagnostic_tests on delete cascade,
 partner_rate numeric(10,2) not null check(partner_rate>=0),            -- INTERNAL
 selling_price numeric(10,2) not null check(selling_price>=0),
 collection_charge numeric(10,2) not null default 0,
 report_hours int not null default 24, home_collection boolean default true, lab_visit boolean default true,
 is_active boolean default true, created_at timestamptz default now(), unique(lab_id,test_id));
create index on lab_test_offerings(test_id); create index on lab_test_offerings(lab_id);

create table doctor_referrals(id uuid primary key default gen_random_uuid(), source text not null check(source in('doctor','hospital','self','other')),
 doctor_name text, clinic_name text, location text, created_at timestamptz default now());
create table bookings(id uuid primary key default gen_random_uuid(), booking_code text unique not null,
 customer_id uuid not null references profiles, offering_id uuid not null references lab_test_offerings,
 appointment_date date not null, time_slot text not null, collection_type text not null check(collection_type in('home','lab')),
 address jsonb, referral_id uuid references doctor_referrals, notes text, internal_notes text,
 selling_price numeric(10,2) not null, partner_cost numeric(10,2) not null, collection_cost numeric(10,2) default 0, other_expenses numeric(10,2) default 0,
 status text not null default 'pending', consent_at timestamptz not null, created_at timestamptz default now(), updated_at timestamptz default now());
create index on bookings(customer_id); create index on bookings(appointment_date); create index on bookings(status);
create table booking_patients(id uuid primary key default gen_random_uuid(), booking_id uuid unique not null references bookings on delete cascade,
 full_name text not null, mobile text not null, email text, age int check(age between 0 and 120), gender text);
create table collection_staff(id uuid primary key references profiles, qualification text not null, is_active boolean default true);
create table collection_assignments(id uuid primary key default gen_random_uuid(), booking_id uuid not null references bookings on delete cascade,
 staff_id uuid not null references collection_staff, status text not null default 'assigned', notes text, updated_at timestamptz default now());
create index on collection_assignments(staff_id);
create table payments(id uuid primary key default gen_random_uuid(), booking_id uuid not null references bookings on delete cascade,
 method text not null check(method in('full_online','advance_online','cash')), mode text not null default 'demo' check(mode in('demo','razorpay')),
 total numeric(10,2) not null, advance_amount numeric(10,2) default 0, status text not null default 'pending'
 check(status in('pending','advance_paid','paid','cash_collected','refunded','failed')),
 gateway_order_id text, gateway_payment_id text, created_at timestamptz default now());
create table lab_payables(id uuid primary key default gen_random_uuid(), booking_id uuid unique not null references bookings on delete cascade,
 amount numeric(10,2) not null, status text not null default 'pending' check(status in('pending','paid','partially_paid')), paid_amount numeric(10,2) default 0);
create table booking_reports(id uuid primary key default gen_random_uuid(), booking_id uuid unique not null references bookings on delete cascade,
 storage_path text not null, lab_verified boolean default false, published boolean default false, uploaded_by uuid references profiles, created_at timestamptz default now());
create table support_requests(id uuid primary key default gen_random_uuid(), customer_id uuid references profiles, booking_id uuid references bookings,
 subject text not null, message text not null, status text default 'open', created_at timestamptz default now());
create table notification_log(id uuid primary key default gen_random_uuid(), booking_id uuid references bookings, event text not null,
 channel text not null default 'none', delivered boolean not null default false, note text, created_at timestamptz default now());
create table admin_audit_logs(id uuid primary key default gen_random_uuid(), actor_id uuid references profiles, action text not null, entity text, entity_id text, meta jsonb, created_at timestamptz default now());
create table platform_settings(key text primary key, value jsonb not null);
insert into platform_settings values('payments','{"full_online":true,"advance":true,"advance_percent":25,"cash":true}'),
 ('cancellation','{"free_until_hours":6}');

-- helper
create function is_admin() returns boolean language sql security definer stable as
$$ select exists(select 1 from profiles where id=auth.uid() and role='admin') $$;

-- RLS: everything locked by default
do $$ declare t text; begin foreach t in array array['profiles','test_categories','laboratories','diagnostic_tests','lab_test_offerings','doctor_referrals','bookings','booking_patients','collection_staff','collection_assignments','payments','lab_payables','booking_reports','support_requests','notification_log','admin_audit_logs','platform_settings'] loop
 execute format('alter table %I enable row level security',t); end loop; end $$;

create policy own_profile on profiles for select using(id=auth.uid() or is_admin());
create policy own_profile_upd on profiles for update using(id=auth.uid()) with check(id=auth.uid() and role='customer');
create policy pub_cat on test_categories for select using(true);
create policy pub_labs on laboratories for select using(is_active and archived_at is null);
create policy pub_tests on diagnostic_tests for select using(is_active and archived_at is null);
-- lab_test_offerings (contains partner_rate): NO customer policy -> admin only. Customers use view below.
create policy admin_offer on lab_test_offerings for all using(is_admin());
create policy own_bookings on bookings for select using(customer_id=auth.uid() or is_admin()
 or exists(select 1 from collection_assignments a where a.booking_id=bookings.id and a.staff_id=auth.uid()));
create policy own_patient on booking_patients for select using(exists(select 1 from bookings b where b.id=booking_id and (b.customer_id=auth.uid() or is_admin()
 or exists(select 1 from collection_assignments a where a.booking_id=b.id and a.staff_id=auth.uid()))));
create policy own_assign on collection_assignments for select using(staff_id=auth.uid() or is_admin());
create policy staff_upd on collection_assignments for update using(staff_id=auth.uid()) with check(staff_id=auth.uid());
create policy own_pay on payments for select using(is_admin() or exists(select 1 from bookings b where b.id=booking_id and b.customer_id=auth.uid()));
create policy own_report on booking_reports for select using(is_admin() or (published and exists(select 1 from bookings b where b.id=booking_id and b.customer_id=auth.uid())));
create policy own_support on support_requests for all using(customer_id=auth.uid() or is_admin());
create policy admin_only1 on doctor_referrals for all using(is_admin());
create policy admin_only2 on lab_payables for all using(is_admin());
create policy admin_only3 on admin_audit_logs for all using(is_admin());
create policy admin_only4 on notification_log for all using(is_admin());
create policy admin_only5 on collection_staff for all using(is_admin());
create policy pub_settings on platform_settings for select using(true);
-- Writes to bookings/payments/reports happen server-side (service role) only.

-- Customer-safe view: NO partner_rate, NO margin. Runs as owner so it bypasses the admin-only policy above.
create view public_offerings as
 select o.id, o.selling_price, o.report_hours, o.home_collection, o.lab_visit,
  l.id lab_id, l.slug lab_slug, l.name lab_name, l.location, l.address, l.accreditation_info, l.is_demo,
  t.id test_id, t.slug test_slug, t.name test_name, t.description, t.preparation, t.sample_type, c.name category
 from lab_test_offerings o join laboratories l on l.id=o.lab_id and l.is_active and l.archived_at is null
 join diagnostic_tests t on t.id=o.test_id and t.is_active and t.archived_at is null
 left join test_categories c on c.id=t.category_id where o.is_active;
grant select on public_offerings to anon, authenticated;

-- Private bucket for reports; no public policies. Access via short-lived signed URLs issued server-side after ownership check.
insert into storage.buckets(id,name,public) values('reports','reports',false) on conflict do nothing;
