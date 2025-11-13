import React from "react";
import { Text, View } from "react-native";

import type { RootStackScreenProps } from "@/navigation/types";

type Props = RootStackScreenProps<"InsideScreen">;

const InsideScreen = ({ navigation, route }: Props) => {
  return (
    <View className="flex-1 items-center justify-center">
      <Text>InsideScreen</Text>
    </View>
  );
};

export default InsideScreen;
