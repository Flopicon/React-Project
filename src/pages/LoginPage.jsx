import { useState } from "react";
import { Modal } from "antd";
import { useLocation, useNavigate } from "react-router";

import LoginForm from "../components/LoginForm.jsx";
import loginBg from "../assets/login.png";

function LoginPage({ onLogin }) {
  const [isLoginOpen, setIsLoginOpen] = useState(true);

  const location = useLocation();
  const navigate = useNavigate();

  const redirectTo = location.state?.redirectTo || "/shop";

  function handleSuccess(userData) {
    onLogin(userData);

    const destination =
      userData.role === "admin"
        ? "/admin"
        : redirectTo.startsWith("/shop/") &&
            redirectTo !== "/shop/login"
          ? redirectTo
          : "/shop";

    navigate(destination, { replace: true });
  }

  function handleCancel() {
    setIsLoginOpen(false);
    navigate("/shop");
  }

  return (
    <div
      className="login-page"
      style={{
        width: "100%",
        minHeight: "100vh",
        backgroundImage: `url(${loginBg})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <Modal
        title="Log in"
        open={isLoginOpen}
        onCancel={handleCancel}
        footer={null}
        centered
        mask={false}
      >
        <LoginForm onLogin={handleSuccess} />
      </Modal>
    </div>
  );
}

export default LoginPage;