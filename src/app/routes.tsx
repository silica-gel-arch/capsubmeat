import { createBrowserRouter, Navigate, useParams } from "react-router";
import { MainLayout } from "./components/MainLayout";
import { HomePage } from "./pages/HomePage";
import { MarketplacePage } from "./pages/MarketplacePage";
import { CommunityPage } from "./pages/CommunityPage";
import { CommunityPostDetailPage } from "./pages/CommunityPostDetailPage";
import { CreatePostPage } from "./pages/CreatePostPage";
import { EditPostPage } from "./pages/EditPostPage";
import { CreateProductPage } from "./pages/CreateProductPage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import { ProfilePage } from "./pages/ProfilePage";
import { PublicProfilePage } from "./pages/PublicProfilePage";
import { ChatPage } from "./pages/ChatPage";
import { SupportPage } from "./pages/SupportPage";
import { NoticePage } from "./pages/NoticePage";
import { FAQPage } from "./pages/FAQPage";
import { InquiryPage } from "./pages/InquiryPage";
import { AdminInquiriesPage } from "./pages/AdminInquiriesPage";
import { AdminUsersPage } from "./pages/AdminUsersPage";
import { AdminReportsPage } from "./pages/AdminReportsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { NotFoundPage } from "./pages/NotFoundPage";

function CommunityPostRedirect() {
  const { id } = useParams();
  return <Navigate to={`/community/post/${id}`} replace />;
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "marketplace", element: <MarketplacePage /> },
      { path: "community", element: <CommunityPage /> },
      { path: "community/post/:id", element: <CommunityPostDetailPage /> },
      { path: "community/create", element: <CreatePostPage /> },
      { path: "community/edit/:id", element: <EditPostPage /> },
      { path: "community/:id", element: <CommunityPostRedirect /> },
      { path: "product/create", element: <CreateProductPage /> },
      { path: "product/:id", element: <ProductDetailPage /> },
      { path: "profile", element: <ProfilePage /> },
      { path: "profile/:id", element: <PublicProfilePage /> },
      { path: "profile/settings", element: <SettingsPage /> },
      { path: "chat", element: <ChatPage /> },
      { path: "support", element: <SupportPage /> },
      { path: "support/notice", element: <NoticePage /> },
      { path: "support/faq", element: <FAQPage /> },
      { path: "support/inquiry", element: <InquiryPage /> },
      { path: "admin/inquiries", element: <AdminInquiriesPage /> },
      { path: "admin/users", element: <AdminUsersPage /> },
      { path: "admin/reports", element: <AdminReportsPage /> },
      { path: "login", element: <LoginPage /> },
      { path: "register", element: <RegisterPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);