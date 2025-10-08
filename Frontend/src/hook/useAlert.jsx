import { useState } from "react";
import Alert from "../components/Alert/Alert.jsx";

export default function useAlert() {
  const [alerts, setAlerts] = useState([]);

  const showAlert = (message, type = "success", duration = 3000) => {
    const id = Date.now();
    setAlerts((prev) => [...prev, { id, message, type, duration }]);
  };

  const removeAlert = (id) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const AlertContainer = () => (
    <>
      {alerts.map((a) => (
        <Alert
          key={a.id}
          type={a.type}
          message={a.message}
          duration={a.duration}
          onClose={() => removeAlert(a.id)}
        />
      ))}
    </>
  );

  return { showAlert, AlertContainer };
}
