import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Animated,
  ScrollView,
  StyleSheet,
  Easing,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";

const Register = () => {
  const navigation = useNavigation();
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState(["", "", "", ""]);
  const [ips, setIps] = useState([]);
  const [isIpProblem, setIsIpProblem] = useState(false);
  const [selectedIp, setSelectedIp] = useState(null);
  const [timer, setTimer] = useState(0);
  const [status, setStatus] = useState("اطلاعات را وارد کنید");

  // انیمیشن اجزای ربات
  const leftEyeAnim = useRef(new Animated.Value(0)).current;
  const rightEyeAnim = useRef(new Animated.Value(0)).current;
  const mouthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // انیمیشن چشم‌ها
    const loopEyes = () => {
      Animated.sequence([
        Animated.timing(leftEyeAnim, {
          toValue: 5,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(leftEyeAnim, {
          toValue: -5,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ]).start(() => loopEyes());
    };
    loopEyes();

    // انیمیشن دهان
    const loopMouth = () => {
      Animated.sequence([
        Animated.timing(mouthAnim, {
          toValue: 10,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(mouthAnim, {
          toValue: 0,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ]).start(() => loopMouth());
    };
    loopMouth();
  }, []);

  // تایمر
  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  // چک کردن توکن
  useEffect(() => {
    const checkToken = async () => {
      const token = await AsyncStorage.getItem("token");

      if (!token) return;
      try {
        const res = await axios.post(
          "https://goodchat.ir/api/users/aut/check_token",
          { token }
        );
        if (res.status === 200) navigation.navigate("Chat");
      } catch {}
    };
    checkToken();
  }, [navigation]);

  const animateMouth = (open) => {
    Animated.timing(mouthAnim, {
      toValue: open ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  const handleEmailSubmit = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("ایمیل نامعتبر!");
      animateMouth(true);
      return;
    }
    try {
      const res = await axios.post(
        "https://goodchat.ir/api/users/aut/register",
        { email }
      );
      if (res.status === 200) {
        console.log(res.data)
        setStep("code");
        setTimer(30);
        setStatus("ایمیل ارسال شد :)");
        animateMouth(false);
      }
    } catch {
      setStatus("خطا در ارسال ایمیل!");
      animateMouth(true);
    }
  };

  const handleCodeChange = (val, idx) => {
    const newCode = [...code];
    newCode[idx] = val.slice(-1);
    setCode(newCode);
  };

  const handleCodeSubmit = async () => {
    const fullCode = code.join("");
    if (fullCode.length !== 4) {
      setStatus("کد باید ۴ رقم باشد!");
      animateMouth(true);
      return;
    }
    const reversed = fullCode.split("").reverse().join("");

    try {
      const res = await axios.post(
        "https://goodchat.ir/api/users/aut/active_code",
        { email, code: reversed }
      );
      if (res.status === 200) {
        await AsyncStorage.setItem("token", res.data.token);
        setStatus("کد صحیح است :)");
        animateMouth(false);
        navigation.navigate("Chat");
      }
    } catch (err) {
      if (err.response?.status === 402) {
        setIps(err.response?.data?.ips.slice(0, 3));
        setIsIpProblem(true);
        setStatus("محدودیت IP! لطفا یکی را حذف کنید");
        animateMouth(true);
      } else {
        console.log(err.response)
        setStatus("خطا در سرور!");
        animateMouth(true);
      }
    }
  };

  const handleDeleteIP = async () => {
    if (!selectedIp) return;
    try {
      await axios.post("https://goodchat.ir/api/users/aut/deleteip", {
        email,
        code,
        selectedIp,
      });
      setIsIpProblem(false);
      setStatus("خوش آمدید :)");
      navigation.navigate("Chat");
    } catch {
      setStatus("خطا در حذف IP!");
    } finally {
      setSelectedIp(null);
    }
  };

  const handleResetsubmit = async () => {
         setStep('email')
  };

  const mouthHeight = mouthAnim.interpolate({
    inputRange: [0, 10],
    outputRange: [6, 16],
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* 🤖 ربات آبی گرادینتی */}
      <View style={styles.robotContainer}>
        {/* هدفون‌ها */}
        <View style={styles.headphones}>
          <View style={[styles.ear, { left: -35 }]} />
          <View style={[styles.ear, { right: -35 }]} />
        </View>

        {/* سر */}
        <LinearGradient
          colors={["#2196f3", "#00bcd4"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.head}
        >
          <Animated.View
            style={[styles.eye, { transform: [{ translateX: leftEyeAnim }] }, { left: 40 }]}
          />
          <Animated.View
            style={[styles.eye, { transform: [{ translateX: rightEyeAnim }] }, { right: 40 }]}
          />
          <Animated.View style={[styles.mouth, { height: mouthHeight }]} />
        </LinearGradient>

        {/* بدن */}
        <LinearGradient
          colors={["#03a9f4", "#0288d1"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.body}
        />
        <Text style={styles.botText}>GoodChatAi</Text>
      </View>

      {/* ⚠️ هشدار IP */}
      {isIpProblem && (
        <View style={styles.ipContainer}>
          <Text style={styles.ipTitle}>⚠️ محدودیت IP</Text>
          {ips.map((ip) => (
            <TouchableOpacity key={ip} onPress={() => setSelectedIp(ip)}>
              <Text style={{ color: selectedIp === ip ? "#7dd3fc" : "#fff" }}>{ip}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            onPress={handleDeleteIP}
            disabled={!selectedIp}
            style={[styles.button, { opacity: selectedIp ? 1 : 0.5 }]}
          >
            <Text>حذف IP</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 📧 فرم ثبت‌نام */}
      {step === "email" && (
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="ایمیل"
            placeholderTextColor="#888"
          />
          <TouchableOpacity style={styles.button} onPress={handleEmailSubmit}>
            <Text>ارسال ایمیل</Text>
          </TouchableOpacity>
        </View>
      )}

      {step === "code" && (
        <View style={styles.form}>
          <View style={{ flexDirection: "row", gap: 10,justifyContent:'center' }}>
            {code.map((c, i) => (
              <TextInput
                key={i}
                style={styles.codeInput}
                value={c}
                onChangeText={(v) => handleCodeChange(v, i)}
                maxLength={1}
              />
            ))}
          </View>
          <TouchableOpacity style={styles.button} onPress={handleCodeSubmit}>
            <Text>تأیید</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.button} onPress={handleResetsubmit}>
            <Text>ارسال مجدد ایمیل</Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={styles.status}>{status}</Text>
      <Text style={styles.bottomText}>GoodChat AI پلتفرم چت جی‌پی‌تی فارسی</Text>
    </ScrollView>
  );
};

export default Register;

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0b1220",
    padding: 20,
  },
  robotContainer: { alignItems: "center", marginBottom: 30 },
  headphones: {
    position: "absolute",
    top: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    width: 180,
    zIndex: 2,
  },
  ear: { width: 20, height: 60, backgroundColor: "#0288d1", borderRadius: 10 },
  head: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  eye: {
    position: "absolute",
    width: 20,
    height: 20,
    backgroundColor: "#fff",
    borderRadius: 10,
    top: 55,
  },
  mouth: {
    position: "absolute",
    bottom: 40,
    width: 50,
    backgroundColor: "#fff",
    borderRadius: 10,
  },
  body: { width: 120, height: 140, marginTop: -20, borderRadius: 20 },
  botText: { color: "#2196f3", fontSize: 28, fontWeight: "bold", marginTop: 20 },
  ipContainer: {
    backgroundColor: "#ff325a52",
    padding: 20,
    borderRadius: 20,
    marginVertical: 20,
    width: "100%",
    alignItems: "center",
  },
  ipTitle: { color: "#fff", fontWeight: "bold", marginBottom: 10 },
  form: { width: "100%", gap: 10, marginBottom: 20 },
  input: {
    backgroundColor: "#111827",
    color: "#fff",
    padding: 14,
    borderRadius: 12,
    fontSize: 18,
    marginBottom: 10,
  },
  codeInput: {
    width: 70,
    textAlign: "center",
    backgroundColor: "#E9EDF7",
    color: "#fff",
    padding: 14,
    borderRadius: 12,
    fontSize: 18,
    color:'black'
  },
  button: {
    backgroundColor: "#7dd3fc",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginVertical: 5,
  },
  status: { color: "#94a3b8", marginTop: 20 },
  bottomText: {
    color: "#fff",
    fontSize: 20,
    marginTop: 40,
    textAlign: "center",
    fontWeight: "bold",
  },
});
