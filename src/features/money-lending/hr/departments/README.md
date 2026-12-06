# Departments

Implemented in `DepartmentManagement.tsx`.

- Create and deactivate institution departments
- Optional department codes and descriptions
- Assign department heads from existing employee profiles
- Assign employees to departments from the employee register

Database table: `public.lending_departments`; employee links are stored on `public.lending_staff_profiles.department_id`.
