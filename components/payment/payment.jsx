import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  Linking,
  ActivityIndicator,
  Image,
  Dimensions,
  Animated,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const PaymentScreen = () => {
  const navigation = useNavigation();
  const [isLogin, setIsLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [hasActivePlan, setHasActivePlan] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // انیمیشن برای دکمه خروج
  const logoutScaleAnim = useState(new Animated.Value(1))[0];

  const plans = [
    {
      id: 1,
      plan: "پایه",
      title: "Basic Plan",
      text: "دسترسی محدود به چت‌بات فارسی، پاسخگویی سریع و تجربه اولیه هوش مصنوعی ایرانی.",
      req: "100 درخواست",
      price: "100,000 تومان",
      amount: 100000,
    },
    {
      id: 2,
      plan: "استاندارد",
      title: "Standard Plan",
      text: "پردازش پیشرفته متن، پاسخ سریع‌تر و پشتیبانی از چند موضوع همزمان.",
      req: "200 درخواست",
      price: "200,000 تومان",
      amount: 200000,
    },
    {
      id: 3,
      plan: "حرفه‌ای",
      title: "Pro Plan",
      text: "پاسخ‌های شخصی‌سازی شده، سرعت بالا و تعامل چندکاربره.",
      req: "300 درخواست",
      price: "300,000 تومان",
      amount: 300000,
    },
    {
      id: 4,
      plan: "اولترا",
      title: "Ultra Plan",
      text: "پاسخ‌های شخصی‌سازی شده، سرعت بالا و تعامل چندکاربره.",
      req: "400 درخواست",
      price: "400,000 تومان",
      amount: 400000,
    },
    {
      id: 5,
      plan: "لجند",
      title: "Legend Plan",
      text: "پاسخ‌های شخصی‌سازی شده، سرعت بالا و تعامل چندکاربره.",
      req: "500 درخواست",
      price: "500,000 تومان",
      amount: 500000,
    },
  ];

  useEffect(() => {
    checkAuth();
    checkPaymentStatus();
  }, []);

  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        navigation.navigate('Register');
        return;
      }

      const res = await axios.post('https://goodchat.ir/api/users/aut/check_token', { token });
      if (res.status === 200) {
        setIsLogin(true);
        setEmail(res.data.user?.email || 'کاربر');
      } else {
        navigation.navigate('Register');
      }
    } catch (error) {
      console.error('Auth error:', error);
      navigation.navigate('Register');
    }
  };

  const checkPaymentStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;

      const res = await axios.post('https://goodchat.ir/api/payment/check', { token });
      if (res.status === 200) {
        setHasActivePlan(true);
      } else {
        setHasActivePlan(false);
      }
    } catch (error) {
      console.error('Payment check error:', error);
      setHasActivePlan(false);
    }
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

  // انیمیشن فشار دکمه
  const handleLogoutPressIn = () => {
    Animated.spring(logoutScaleAnim, {
      toValue: 0.9,
      tension: 50,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  const handleLogoutPressOut = () => {
    Animated.spring(logoutScaleAnim, {
      toValue: 1,
      tension: 50,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  const handlePlanClick = (plan) => {
    setSelectedPlan(plan);
    setShowModal(true);
  };

  const handlePayment = async () => {
    if (!selectedPlan) return;

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await axios.post('https://goodchat.ir/api/payment/paying', {
        token,
        plane: selectedPlan.id,
      });

      if (res.status === 200 && res.data.payment_url) {
        const canOpen = await Linking.canOpenURL(res.data.payment_url);
        if (canOpen) {
          await Linking.openURL(res.data.payment_url);
        } else {
          Alert.alert('خطا', 'امکان باز کردن درگاه پرداخت وجود ندارد');
        }
      }
    } catch (error) {
      console.error('Payment error:', error);
      Alert.alert('خطا', 'خطا در ایجاد پرداخت. دوباره تلاش کنید.');
    } finally {
      setLoading(false);
      setShowModal(false);
    }
  };

  const renderPlanItem = (plan, index) => (
    <TouchableOpacity
      key={plan.id}
      style={[
        styles.planCard,
        index % 2 === 0 ? styles.planCardLeft : styles.planCardRight,
      ]}
      onPress={() => handlePlanClick(plan)}
      activeOpacity={0.8}
    >
      <View style={styles.timelineDot} />
      <View style={styles.planContent}>
        <View style={styles.planHeader}>
          <Text style={styles.planType}>{plan.plan}</Text>
          <Text style={styles.planTitle}>{plan.title}</Text>
        </View>
        <Text style={styles.planRequests}>{plan.req}</Text>
        <Text style={styles.planDescription}>{plan.text}</Text>
        <View style={styles.planFooter}>
          <Text style={styles.planPrice}>{plan.price}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (!hasActivePlan) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>GoodChat</Text>
          <Text style={styles.headerSubtitle}>چت زیبا</Text>
        </View>

        <View style={styles.activePlanContainer}>
          <Text style={styles.activePlanText}>
            پلن شما فعال است و هنوز تمام نشده لطفا به صفحه چت برگردید
          </Text>
          <TouchableOpacity
            style={styles.chatButton}
            onPress={() => navigation.navigate('Chat')}
          >
            <Text style={styles.chatButtonText}>برگشت به صفحه چت</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <Text style={styles.headerTitle}>GoodChat</Text>
          <Text style={styles.headerSubtitle}>چت زیبا</Text>
        </View>
        
        {isLogin && (
          <View style={styles.userSection}>
            <Animated.View style={{ transform: [{ scale: logoutScaleAnim }] }}>
              <TouchableOpacity 
                onPress={handleLogout}
                onPressIn={handleLogoutPressIn}
                onPressOut={handleLogoutPressOut}
                style={styles.logoutButton}
                activeOpacity={0.8}
              >
                <View style={styles.logoutButtonContent}>
                  <Text style={styles.logoutIcon}>🚪</Text>
                  <Text style={styles.logoutText}>خروج</Text>
                </View>
                <View style={styles.logoutGlow} />
              </TouchableOpacity>
            </Animated.View>
            
            <View style={styles.userInfo}>
              <Image 
                source={{ uri: 'https://cdn-icons-png.flaticon.com/512/149/149071.png' }}
                style={styles.userAvatar}
              />
              <Text style={styles.userEmail}>{email}</Text>
            </View>
          </View>
        )}
      </View>

      {/* Pricing Section */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>تعرفه‌ها</Text>
        
        <View style={styles.timelineContainer}>
          <View style={styles.timelineLine} />
          {plans.map((plan, index) => renderPlanItem(plan, index))}
        </View>
      </ScrollView>

      {/* Payment Modal */}
      <Modal
        visible={showModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>اطلاعات پلن</Text>
            
            <View style={styles.modalInfo}>
              <Text style={styles.modalLabel}>نام پلن:</Text>
              <Text style={styles.modalValue}>{selectedPlan?.plan}</Text>
            </View>
            
            <View style={styles.modalInfo}>
              <Text style={styles.modalLabel}>عنوان:</Text>
              <Text style={styles.modalValue}>{selectedPlan?.title}</Text>
            </View>
            
            <View style={styles.modalInfo}>
              <Text style={styles.modalLabel}>تعداد درخواست:</Text>
              <Text style={styles.modalValue}>{selectedPlan?.req}</Text>
            </View>
            
            <View style={styles.modalInfo}>
              <Text style={styles.modalLabel}>قیمت:</Text>
              <Text style={styles.modalValue}>{selectedPlan?.price}</Text>
            </View>
            
            <View style={styles.modalInfo}>
              <Text style={styles.modalLabel}>توضیحات:</Text>
              <Text style={styles.modalValue}>{selectedPlan?.text}</Text>
            </View>

            <TouchableOpacity
              style={[styles.paymentButton, loading && styles.paymentButtonDisabled]}
              onPress={handlePayment}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.paymentButtonText}>
                  انتقال به درگاه پرداخت
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowModal(false)}
            >
              <Text style={styles.cancelButtonText}>انصراف</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1220',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingTop: 30,
  },
  logoContainer: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#e0a3ff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#cfc0e8',
    marginTop: 2,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // استایل‌های حرفه‌ای برای دکمه خروج
  logoutButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 25,
    position:'relative',
    left:100,
    bottom:8,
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
  logoutIcon: {
    fontSize: 16,
    marginLeft: 6,
  },
  logoutText: {
    color: '#fca5a5',
    fontSize: 14,
    fontWeight: '700',
    textShadowColor: 'rgba(239, 68, 68, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  logoutGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 25,
  },
  userInfo: {
    alignItems: 'center',
  },
  userAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  userEmail: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 28,
    color: '#e0a3ff',
    fontWeight: '800',
    textAlign: 'center',
    marginVertical: 20,
  },
  timelineContainer: {
    position: 'relative',
    marginBottom: 30,
  },
  timelineLine: {
    position: 'absolute',
    left: '50%',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: 'rgba(224, 163, 255, 0.3)',
    marginLeft: -1,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
    width: '85%',
  },
  planCardLeft: {
    alignSelf: 'flex-start',
  },
  planCardRight: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse',
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#e0a3ff',
    zIndex: 1,
    marginHorizontal: 10,
  },
  planContent: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(224, 163, 255, 0.2)',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  planType: {
    color: '#e0a3ff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  planTitle: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  planRequests: {
    color: '#bfb6d9',
    fontSize: 12,
    marginBottom: 8,
  },
  planDescription: {
    color: '#a0a0a0',
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 10,
  },
  planFooter: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    paddingTop: 10,
  },
  planPrice: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
  },
  activePlanContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  activePlanText: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 28,
  },
  chatButton: {
    backgroundColor: '#e0a3ff',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 12,
  },
  chatButtonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1a2235',
    padding: 20,
    borderRadius: 15,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    color: '#e0a3ff',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  modalLabel: {
    color: '#bfb6d9',
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  modalValue: {
    color: '#fff',
    fontSize: 14,
    flex: 2,
    textAlign: 'left',
  },
  paymentButton: {
    backgroundColor: '#e0a3ff',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 10,
  },
  paymentButtonDisabled: {
    opacity: 0.6,
  },
  paymentButtonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16,
  },
  cancelButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#bfb6d9',
    fontSize: 14,
  },
});

export default PaymentScreen;