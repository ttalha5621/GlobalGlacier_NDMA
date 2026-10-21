import { RouterProvider } from "react-router-dom";
import { Provider } from "react-redux";
import { MotionConfig } from "framer-motion";
import { store } from "./store/store";
import { router } from "./routes/AppRoutes";

export default function App() {
  return (
    <Provider store={store}>
      <MotionConfig reducedMotion="user">
        <RouterProvider router={router} />
      </MotionConfig>
    </Provider>
  );
}
