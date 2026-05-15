import { useEffect, useState } from 'react';
import Purchases, { CustomerInfo } from 'react-native-purchases';
import { getCustomerInfo, hasPremium } from '../constants/purchases';

export interface SubscriptionState {
  isPremium: boolean;
  customerInfo: CustomerInfo | null;
  loading: boolean;
}

export function useSubscription(): SubscriptionState {
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCustomerInfo()
      .then(info => {
        setCustomerInfo(info);
      })
      .catch(() => {
        // Geen netwerk of nog niet geconfigureerd
      })
      .finally(() => setLoading(false));

    const listener = (info: CustomerInfo) => setCustomerInfo(info);
    Purchases.addCustomerInfoUpdateListener(listener);

    return () => { Purchases.removeCustomerInfoUpdateListener(listener); };
  }, []);

  return {
    isPremium: customerInfo ? hasPremium(customerInfo) : false,
    customerInfo,
    loading,
  };
}
