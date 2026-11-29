INSERT INTO employees (employee_id, first_name, last_name, email, phone, department, designation, salary, joining_date, employment_status) VALUES
('EMP-1001', 'Avery', 'Morgan', 'avery.morgan@example.com', '+1 555-0101', 'Engineering', 'Senior Software Engineer', 118000, '2021-03-15', 'Active'),
('EMP-1002', 'Jordan', 'Lee', 'jordan.lee@example.com', '+1 555-0102', 'Product', 'Product Manager', 105000, '2022-07-11', 'Active'),
('EMP-1003', 'Samira', 'Patel', 'samira.patel@example.com', '+1 555-0103', 'Design', 'Product Designer', 92000, '2023-01-23', 'On Leave'),
('EMP-1004', 'Noah', 'Williams', 'noah.williams@example.com', '+1 555-0104', 'Engineering', 'Platform Engineer', 110000, '2020-11-02', 'Active'),
('EMP-1005', 'Mia', 'Chen', 'mia.chen@example.com', '+1 555-0105', 'Finance', 'Financial Analyst', 78000, '2023-05-08', 'Active'),
('EMP-1006', 'Elias', 'Rivera', 'elias.rivera@example.com', '+1 555-0106', 'People', 'People Operations Lead', 88000, '2019-09-16', 'Inactive'),
('EMP-1007', 'Zoe', 'Thompson', 'zoe.thompson@example.com', '+1 555-0107', 'Marketing', 'Content Strategist', 76000, '2024-02-12', 'Active'),
('EMP-1008', 'Theo', 'Anderson', 'theo.anderson@example.com', '+1 555-0108', 'Sales', 'Account Executive', 84000, '2022-10-03', 'Active'),
('EMP-1009', 'Nia', 'Johnson', 'nia.johnson@example.com', '+1 555-0109', 'Engineering', 'QA Engineer', 97000, '2021-06-28', 'On Leave'),
('EMP-1010', 'Lucas', 'Bennett', 'lucas.bennett@example.com', '+1 555-0110', 'Operations', 'Operations Manager', 99000, '2018-04-19', 'Terminated')
ON CONFLICT (employee_id) DO NOTHING;
