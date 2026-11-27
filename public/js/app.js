import { registerActions } from "./controllers/actions.js";
import { registerForms } from "./controllers/forms.js";
import { initializeRuntime } from "./controllers/runtime.js";
import { render } from "./router.js";

registerActions();
registerForms();
initializeRuntime();
render();
