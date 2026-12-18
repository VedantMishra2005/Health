create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,full_name,mobile) values(new.id,new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'mobile'); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();
-- Customer's own bookings with names; no partner cost. Filtered by auth.uid().
create view my_bookings as
 select b.id,b.booking_code,b.appointment_date,b.time_slot,b.collection_type,b.selling_price,b.status,b.created_at,
  t.name test_name,l.name lab_name,p.status payment_status,p.method payment_method
 from bookings b join lab_test_offerings o on o.id=b.offering_id join diagnostic_tests t on t.id=o.test_id
 join laboratories l on l.id=o.lab_id left join payments p on p.booking_id=b.id where b.customer_id=auth.uid();
grant select on my_bookings to authenticated;
