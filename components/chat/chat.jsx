import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Animated,
  Dimensions,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import axios from "axios";

const { width, height } = Dimensions.get('window');

const Chat = ({ navigation }) => {
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [thinkingMode, setThinkingMode] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState([]);
  const [userName, setUserName] = useState("person");
  const [count, setCount] = useState(0);
  
  const scrollRef = useRef();
  const dotsAnim = useRef(new Animated.Value(0)).current;

  // آیکون‌های آنلاین
    // آیکون‌های آنلاین
  const ICONS = {
    selectFile: "https://goodchat.ir/img/selectfiel.png",
    send: "https://goodchat.ir/img/send.png",
    stop: "https://goodchat.ir/img/stop.png",
    delete: "https://goodchat.ir/img/delete.png",
  };


  // انیمیشن نقطه‌های در حال فکر کردن
  useEffect(() => {
    if (thinkingMode) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(dotsAnim, {
            toValue: 3,
            duration: 900,
            useNativeDriver: false,
          }),
          Animated.timing(dotsAnim, {
            toValue: 0,
            duration: 100,
            useNativeDriver: false,
          }),
        ])
      ).start();
    }
  }, [thinkingMode]);

  useEffect(() => {
    const checkAccount = async () => {
      const token = await AsyncStorage.getItem("token");
      if (!token) return navigation.replace("Register");
      try {
        const res = await axios.post(
          "https://goodchat.ir/api/chat/check_account",
          { token }
        );
        if (res.status === 200) {
          setUserName(res.data.username);
          setCount(res.data.count);
          appendMessage("خب بیا شروع کنیم هرچی دوست داری بپرس😊", "bot");
        } else if (res.status === 203) {
          appendMessage("اتمام اشتراک لطفا به صفحه پرداخت بروید😊", "bot");
          setTimeout(() => navigation.replace("Payment"), 1500);
        }
      } catch {
        appendMessage("مشکل در برقراری ارتباط با سرور!", "bot");
      }
    };
    checkAccount();
  }, []);

  const appendMessage = (text, who, fileUri = null, fileName = null) => {
    setMessages((prev) => [...prev, { 
      text, 
      who, 
      fileUri, 
      fileName, 
      id: Date.now() + Math.random() 
    }]);
  };

  const pickFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        multiple: true,
      });
      if (res.assets) {
        setAttachedFiles((prev) => [...prev, ...res.assets]);
      }
    } catch (error) {
      console.log("File pick error:", error);
      Alert.alert("خطا", "مشکل در انتخاب فایل");
    }
  };

  const handleSend = async () => {
    if (!message.trim() && attachedFiles.length === 0) return;

    const token = await AsyncStorage.getItem("token");
    if (!token) {
      navigation.replace("Register");
      return;
    }
    
    // اضافه کردن پیام کاربر
    appendMessage(message, "user");
    
    // اضافه کردن فایل‌ها به عنوان پیام کاربر
    attachedFiles.forEach((f) => appendMessage("", "user", f.uri, f.name));
    
    const userMessage = message;
    const filesToSend = [...attachedFiles];
    
    setMessage("");
    setAttachedFiles([]);
    setThinkingMode(true);

    try {
      const formData = new FormData();
      formData.append("message", userMessage);
      formData.append("token", token);
      
      filesToSend.forEach((file) => {
        formData.append("file", {
          uri: file.uri,
          type: file.mimeType || "application/octet-stream",
          name: file.name,
        });
      });

      const response = await axios.post(
        "https://goodchat.ir/api/chat/ask",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          timeout: 30000,
        }
      );
      console.log(response.data)

      if (response.data) {
        
        appendMessage(response.data, "bot");
        setCount(prev => prev - 1);
      } else {
        appendMessage("پاسخی دریافت نشد 🤖", "bot");
      }

    } catch (error) {
      console.error("Error:", error);
      if (error.response) {
        appendMessage(`خطا: ${error.response.data?.error || "مشکل در ارتباط با سرور"}`, "bot");
      } else if (error.request) {
        appendMessage("خطا در برقراری ارتباط با سرور 😞", "bot");
      } else {
        appendMessage("خطایی رخ داد 😞", "bot");
      }
    } finally {
      setThinkingMode(false);
    }
  };

  const renderDots = () => {
    const dots = Math.floor(dotsAnim.__getValue() % 4);
    return "🤔 در حال فکر کردن" + ".".repeat(dots);
  };
  // تابع حرفه‌ای برای خروج
  const handleLogout = () => {
    Alert.alert(
      'خروج از حساب',
      'آیا مطمئن هستید که می‌خواهید از حساب خود خارج شوید؟',
      [
        {
          text: 'انصراف',
          style: 'cancel',
          onPress: () => {
            // انیمیشن بازگشت
            Animated.spring(logoutScaleAnim, {
              toValue: 1,
              tension: 50,
              friction: 3,
              useNativeDriver: true,
            }).start();
          }
        },
        {
          text: 'خروج',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.removeItem('token');
            setIsLogin(false);
            navigation.navigate('Register');
          },
        },
      ],
      { cancelable: true }
    );
  };

  const renderCodeBlock = (text) => {
    const codeMatch = text.match(/```(\w+)?\n([\s\S]*?)```/);
    if (codeMatch) {
      const [, language, code] = codeMatch;
      return (
        <View style={styles.codeBlock}>
          <View style={styles.codeHeader}>
            <Text style={styles.codeLanguage}>{language || 'text'}</Text>
          </View>
          <ScrollView horizontal>
            <Text style={styles.codeText}>{code.trim()}</Text>
          </ScrollView>
        </View>
      );
    }
    return <Text style={styles.msgText}>{text}</Text>;
  };

  const RobotHead = () => {
    return (
      <View style={styles.robotContainer}>
        <View style={styles.robotHead}>
          <Image
            source={{
              uri: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f916.png",
            }}
            style={styles.robotImage}
          />
        </View>
        <Text style={styles.req}>تعداد درخواست های باقی مانده: {count}</Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <Image
            source={{
              uri: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f4ac.png",
            }}
            style={styles.botIcon}
          />
          <View style={styles.userText}>
            <Text style={styles.username}>{userName}</Text>
            <TouchableOpacity 
                            onPress={handleLogout}
                            style={styles.logoutButton}
                            activeOpacity={0.8}
                          >
                            <View style={styles.logoutButtonContent}>
                              <Text style={styles.logoutIcon}>🚪</Text>
                              <Text style={styles.logoutText}>خروج</Text>
                            </View>
                            <View style={styles.logoutGlow} />
              </TouchableOpacity>
            <Text style={styles.subtitle}>پایه چت هستی؟</Text>
          </View>
        </View>

        <RobotHead />
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollRef}
        style={styles.messages}
        onContentSizeChange={() =>
          scrollRef.current?.scrollToEnd({ animated: true })
        }
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((msg) => (
          <View
            key={msg.id}
            style={[
              styles.messageBubble,
              msg.who === "user" ? styles.userMsg : styles.botMsg,
            ]}
          >
            {msg.fileUri ? (
              /\.(jpg|jpeg|png|gif|webp)$/i.test(msg.fileName || '') ? (
                <Image
                  source={{ uri: msg.fileUri }}
                  style={styles.messageImage}
                  resizeMode="cover"
                />
              ) : (
                <TouchableOpacity
                  onPress={() => Alert.alert("فایل", `فایل: ${msg.fileName}`)}
                >
                  <Text style={styles.fileLink}>📄 {msg.fileName}</Text>
                </TouchableOpacity>
              )
            ) : msg.who === "bot" ? (
              renderCodeBlock(msg.text)
            ) : (
              <Text style={[styles.msgText, msg.who === "user" && styles.userMsgText]}>
                {msg.text}
              </Text>
            )}
          </View>
        ))}
        
        {thinkingMode && (
          <View style={[styles.messageBubble, styles.botMsg]}>
            <Text style={styles.msgText}>{renderDots()}</Text>
          </View>
        )}
      </ScrollView>

      {/* Attached Files */}
      {attachedFiles.length > 0 && (
        <ScrollView horizontal style={styles.filePreview}>
          {attachedFiles.map((f, i) => (
            <View key={i} style={styles.fileBox}>
              {/\.(jpg|jpeg|png|gif|webp)$/i.test(f.name) ? (
                <Image source={{ uri: f.uri }} style={styles.previewImage} />
              ) : (
                <Text numberOfLines={1} style={styles.fileName}>
                  📄 {f.name}
                </Text>
              )}
              <TouchableOpacity
                onPress={() =>
                  setAttachedFiles((prev) => prev.filter((_, idx) => idx !== i))
                }
              >
                <Image 
                  source={{ uri: ICONS.delete }}
                  style={styles.deleteIcon}
                />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Composer */}
      <View style={styles.composer}>
        <View style={styles.inputContainer}>
          <TouchableOpacity onPress={pickFile} style={styles.iconBtn}>
            <Image
              source={{ uri: ICONS.selectFile }}
              style={styles.icon}
            />
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            placeholder="متنی بنویس یا فایل بفرست..."
            placeholderTextColor="#aaa"
            value={message}
            onChangeText={setMessage}
            multiline
            textAlign="right"
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />

          <TouchableOpacity 
            onPress={handleSend} 
            style={styles.iconBtn}
            disabled={thinkingMode}
          >
            <Image
              source={{ uri: thinkingMode ? ICONS.stop : ICONS.send }}
              style={styles.icon}
            />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1e40af",
  },
  header: {
    backgroundColor: "#1e3a8a",
    paddingVertical: 15,
    paddingHorizontal: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "#3b82f6",
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  botIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginLeft: 10,
  },
  userText: {
    alignItems: "flex-end",
  },
  username: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 17,
  },
  subtitle: {
    color: "#dbeafe",
    fontSize: 13,
    marginTop: 2,
  },
  robotContainer: {
    alignItems: "center",
  },
  robotHead: {
    marginBottom: 5,
  },
  robotImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
    logoutButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 4,
    paddingVertical: 2,
    left:3,
    borderRadius: 25,
    position:'relative',
  
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    marginRight: 15,
    shadowColor: '#ef4444',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    position: 'relative',
    overflow: 'hidden',
  },
  logoutButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  
  },
  req: {
    color: "#bfdbfe",
    fontSize: 12,
    textAlign: "center",
  },
  messages: {
    flex: 1,
    padding: 10,
  },
  messageBubble: {
    borderRadius: 14,
    padding: 12,
    marginVertical: 5,
    maxWidth: "80%",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  userMsg: {
    backgroundColor: "#3b82f6",
    alignSelf: "flex-end",
    marginLeft: 50,
  },
  botMsg: {
    backgroundColor: "#e5e7eb",
    alignSelf: "flex-start",
    marginRight: 50,
  },
  msgText: {
    fontSize: 15,
    color: "#111",
    textAlign: "right",
    lineHeight: 20,
  },
  userMsgText: {
    color: "#fff",
  },
  messageImage: {
    width: 200,
    height: 150,
    borderRadius: 10,
  },
  fileLink: {
    color: "#2563eb",
    fontSize: 14,
    textDecorationLine: "underline",
  },
  codeBlock: {
    backgroundColor: "#1e1e2f",
    borderRadius: 8,
    padding: 10,
    marginVertical: 5,
  },
  codeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  codeLanguage: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },
  codeText: {
    color: "#fff",
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 12,
    textAlign: "left",
  },
  composer: {
    backgroundColor: "#1e40af",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderTopWidth: 1,
    borderColor: "#3b82f6",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 25,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  input: {
    flex: 1,
    fontSize: 15,
    maxHeight: 100,
    color: "#000",
    textAlign: "right",
    paddingHorizontal: 10,
  },
  iconBtn: {
    padding: 8,
  },
  icon: {
    width: 20,
    height: 20,
  },
  filePreview: {
    backgroundColor: "#eff6ff",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderTopWidth: 1,
    borderColor: "#cbd5e1",
    maxHeight: 100,
  },
  fileBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 8,
    marginHorizontal: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  previewImage: {
    width: 50,
    height: 50,
    borderRadius: 5,
    marginRight: 8,
  },
  fileName: {
    color: "#111",
    fontSize: 12,
    marginRight: 8,
    maxWidth: 100,
  },
  deleteIcon: {
    width: 16,
    height: 16,
  },
});

export default Chat;

  