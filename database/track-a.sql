begin;

alter table public.products
add column user_id uuid
references auth.users(id)
on delete cascade;

-- Assign the existing sample products to your account.
update public.products
set user_id = 'YOUR-USER-UUID'
where user_id is null;

-- Every product must have an owner.
alter table public.products
alter column user_id set not null;

-- Default owner for authenticated database inserts.
alter table public.products
alter column user_id set default auth.uid();

-- Improve queries that retrieve a user's products.
create index products_user_id_idx
on public.products(user_id);

-- Enforce nonnegative inventory at the database level.
alter table public.products
add constraint products_stock_nonnegative
check (stock_quantity >= 0);

-- Ensure visibility is always explicitly true or false.
update public.products
set is_active = true
where is_active is null;

alter table public.products
alter column is_active set not null;

commit;






















begin;

alter table public.products
enable row level security;

-- Give visitors read access only.
revoke all privileges on table public.products
from anon, authenticated;

grant select on table public.products
to anon;

-- Logged-in users may perform CRUD operations,
-- subject to the RLS policies below.
grant select, insert, update, delete
on table public.products
to authenticated;


-- SELECT: Anyone can see active products.
-- Owners can also see their inactive products.
create policy "Read active or owned products"
on public.products
for select
to anon, authenticated
using (
    is_active = true
    or (select auth.uid()) = user_id
);


-- INSERT: Users can create products for themselves.
create policy "Create own products"
on public.products
for insert
to authenticated
with check (
    (select auth.uid()) = user_id
);


-- UPDATE: Users can modify only their own products.
create policy "Update own products"
on public.products
for update
to authenticated
using (
    (select auth.uid()) = user_id
)
with check (
    (select auth.uid()) = user_id
);


-- DELETE: Users can delete only their own products.
create policy "Delete own products"
on public.products
for delete
to authenticated
using (
    (select auth.uid()) = user_id
);

commit;