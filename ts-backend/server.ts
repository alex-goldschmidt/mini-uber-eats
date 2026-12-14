import { createApp } from "./app.js";
import { createDatabase } from "./database.js";

const PORT = 3001;
const app = createApp(createDatabase());
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
