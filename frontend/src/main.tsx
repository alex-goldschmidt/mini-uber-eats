import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "./queries/client";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import CustomerPage from "./pages/CustomerPage";
import DriverPage from "./pages/DriverPage";
import DbPage from "./pages/DbPage";
import Nav from "./components/Nav";


const queryClient = createQueryClient();
const root = document.getElementById("root");
if (!root) throw new Error("Missing root element");

ReactDOM.createRoot(root).render(
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <Nav />
      <Routes>
        <Route path="/" element={<CustomerPage />} />
        <Route path="/customer" element={<CustomerPage />} />
        <Route path="/driver" element={<DriverPage />} />
        <Route path="/db" element={<DbPage />} />
      </Routes>
    </BrowserRouter>
  </QueryClientProvider>
);
