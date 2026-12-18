-- DEMO DATA ONLY. Fictional labs, not real partners. Delete with: delete from laboratories where is_demo;
insert into test_categories(name) values('Blood Tests'),('Liver Tests'),('Kidney Tests'),('Thyroid Tests'),('Diabetes Tests'),('Vitamin Tests'),('Lipid Tests');
insert into laboratories(slug,name,location,address,is_demo) values
('demo-supreme-labs','Supreme Labs (DEMO)','Gomti Nagar, Lucknow','Demo address',true),
('demo-max-lab','Max Lab (DEMO)','Aliganj, Lucknow','Demo address',true),
('demo-xyz-diagnostics','XYZ Diagnostics (DEMO)','Hazratganj, Lucknow','Demo address',true);
insert into diagnostic_tests(slug,name,category_id,sample_type,preparation) select v.s,v.n,c.id,v.st,v.p from (values
('cbc','CBC (Complete Blood Count)','Blood Tests','Blood','No fasting required'),
('lft','LFT (Liver Function Test)','Liver Tests','Blood','8-10 hours fasting advised'),
('kft','KFT (Kidney Function Test)','Kidney Tests','Blood','No special preparation'),
('thyroid-profile','Thyroid Profile (T3, T4, TSH)','Thyroid Tests','Blood','No fasting required'),
('lipid-profile','Lipid Profile','Lipid Tests','Blood','9-12 hours fasting required'),
('blood-sugar-fasting','Blood Sugar (Fasting)','Diabetes Tests','Blood','8-10 hours fasting'),
('hba1c','HbA1c','Diabetes Tests','Blood','No fasting required'),
('vitamin-b12','Vitamin B12','Vitamin Tests','Blood','8 hours fasting advised'),
('vitamin-d','Vitamin D (25-OH)','Vitamin Tests','Blood','No fasting required'),
('esr','ESR','Blood Tests','Blood','No fasting required')) v(s,n,cat,st,p) join test_categories c on c.name=v.cat;
-- offerings: partner rate varies per lab
insert into lab_test_offerings(lab_id,test_id,partner_rate,selling_price,collection_charge,report_hours)
select l.id,t.id, b.base*m.f, round(b.base*m.f*m.k,-1), 0, m.h from laboratories l
join (values('demo-supreme-labs',1.0,2.2,24),('demo-max-lab',1.2,1.9,12),('demo-xyz-diagnostics',0.9,2.4,36)) m(s,f,k,h) on m.s=l.slug
cross join diagnostic_tests t join (values('cbc',180),('lft',350),('kft',320),('thyroid-profile',380),('lipid-profile',300),('blood-sugar-fasting',60),('hba1c',320),('vitamin-b12',450),('vitamin-d',700),('esr',50)) b(s,base) on b.s=t.slug;
