# Admin Tool Publishing Test Cases

## Web Unit Tests

1. Admin login uses the API
   - Mock `POST /auth/login`.
   - Enter `admin@ai-tools.local` and `admin123456`.
   - Submit the form.
   - Expect the login request payload to contain email and password.
   - Expect the authenticated admin screen to render.

2. Admin loads database-backed catalog data
   - Mock `GET /admin/categories` and `GET /admin/tools`.
   - Log in.
   - Expect existing categories and tools returned by the API to render.

3. Category creation posts to the API
   - Log in.
   - Fill category name, slug, description, icon, sort order, and enabled state.
   - Submit.
   - Expect `POST /admin/categories` to receive a `CategoryInput` payload.
   - Expect the refreshed category list to show the new category.

4. Local tool publishing posts distribution metadata
   - Log in.
   - Fill tool fields.
   - Select a category.
   - Select `local` or `hybrid`.
   - Fill package path, README path, start command, local URL, requirements, and supported platforms.
   - Submit.
   - Expect `POST /admin/tools` to receive `executionMode` and `distributionConfig`.

5. Hosted tool without plugin config shows API error
   - Select `hosted`.
   - Submit without plugin config.
   - Mock API error.
   - Expect a readable error message and unchanged form values.

6. Chinese admin UI is readable
   - Render `AdminPanel` with `language="zh"`.
   - Expect readable Chinese text such as `管理员登录`, `分类管理`, and `工具发布`.
   - Assert common garbled fragments are absent.

## API Tests

1. Existing category service tests continue to pass.
2. Existing tool service tests continue to pass for hosted, local, and hybrid runtime validation.
3. Catalog database persistence tests continue to prove seeded local video metadata.

## Browser Verification

1. Open `http://127.0.0.1:5173/`.
2. Click `新建`.
3. Log in.
4. Confirm existing database category and Local Video Toolkit appear in admin lists.
5. Create a new enabled local tool.
6. Return to the public tool library.
7. Confirm the new tool appears in the public catalog after refresh.

## Regression Checks

- Public tool library still shows only database-backed tools.
- Sidebar still has one `工具库` entry and no `工作台` entry.
- Local Video Toolkit detail still displays local package instructions.
- Build and all tests pass.
