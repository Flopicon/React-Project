import { useState } from "react";
import { Modal, Button, Typography } from "antd";
import { useLocation, useNavigate } from "react-router";

import LoginForm from "../components/LoginForm.jsx";
import RegisterForm from "../components/RegisterForm.jsx";
import loginBg from "../assets/login.png";

const { Text } = Typography;

function LoginPage({ onLogin }) {
  const [isLoginOpen, setIsLoginOpen] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);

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
        title={isRegistering ? "Create Account" : "Log in"}
        open={isLoginOpen}
        onCancel={handleCancel}
        footer={null}
        centered
        mask={false}
      >
        {isRegistering ? (
          <RegisterForm onLogin={handleSuccess} />
        ) : (
          <LoginForm onLogin={handleSuccess} />
        )}

        <div style={{ textAlign: "center" }}>
          <Text type="secondary">
            {isRegistering
              ? "Already have an account?"
              : "Don't have an account?"}
          </Text>

          <Button
            type="link"
            onClick={() =>
              setIsRegistering((previous) => !previous)
            }
          >
            {isRegistering ? "Log in" : "Register"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default LoginPage;