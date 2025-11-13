import React from "react";
import { View } from "react-native";

import LoginWithEmailPassword from "@/components/LoginWithEmailPassword";

const LoginModalScreen = () => {
  return (
    <View style={{ flex: 1, backgroundColor: "#0a0a0f" }}>
      <LoginWithEmailPassword />
    </View>
  );
};

export default LoginModalScreen;
