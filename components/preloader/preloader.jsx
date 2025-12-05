import React, { useEffect, useState } from "react";
import { View, ActivityIndicator, StyleSheet, Text } from "react-native";

const Preloader = ({ onLoad }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // شبیه‌سازی بارگذاری
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          onLoad(); // وقتی بارگذاری تمام شد
          return 100;
        }
        return prev + 5; // هر 5 درصد پیشرفت
      });
    }, 100);
    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#7dd3fc" />
      <Text style={styles.text}>در حال بارگذاری... {progress}%</Text>
    </View>
  );
};

export default Preloader;

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0b1220" },
  text: { marginTop: 20, color: "#fff", fontSize: 18 }
});
