'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Package, User, MapPin, Lock, Save, LogOut, Eye, EyeOff, CheckCircle, AlertCircle, Mail,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import OrdersList from './OrdersList';

interface Order {
  id: number;
  number: string;
  status: string;
  date: string;
  total: string;
  itemCount: number;
}

interface CustomerData {
  firstName: string;
  lastName: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  postcode: string;
}

interface Props {
  email: string;
  customer: CustomerData;
  orders: Order[];
}

function StatusMsg({ ok, msg }: { ok: boolean; msg: string }) {
  return (
    <div className={`flex items-center gap-2 text-sm rounded-lg px-4 py-3 mt-4 ${ok ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
      {ok ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
      {msg}
    </div>
  );
}

export default function AccountDashboard({ email, customer, orders }: Props) {
  // Profile
  const [firstName, setFirstName] = useState(customer.firstName);
  const [lastName, setLastName] = useState(customer.lastName);
  const [profileStatus, setProfileStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // Address
  const [phone, setPhone] = useState(customer.phone);
  const [address1, setAddress1] = useState(customer.address1);
  const [address2, setAddress2] = useState(customer.address2);
  const [city, setCity] = useState(customer.city);
  const [state, setState] = useState(customer.state);
  const [postcode, setPostcode] = useState(customer.postcode);
  const [addressStatus, setAddressStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [addressLoading, setAddressLoading] = useState(false);

  // Password
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [passwordLoading, setPasswordLoading] = useState(false);

  async function saveProfile() {
    setProfileLoading(true);
    setProfileStatus(null);
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName }),
      });
      const data = await res.json().catch(() => ({})) as { error?: string };
      setProfileStatus(res.ok ? { ok: true, msg: 'Profile saved successfully.' } : { ok: false, msg: data.error ?? 'Failed to save.' });
    } catch {
      setProfileStatus({ ok: false, msg: 'Could not save. Check your connection and try again.' });
    } finally {
      setProfileLoading(false);
    }
  }

  async function saveAddress() {
    setAddressLoading(true);
    setAddressStatus(null);
    try {
      const res = await fetch('/api/account/address', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, address1, address2, city, state, postcode }),
      });
      const data = await res.json().catch(() => ({})) as { error?: string };
      setAddressStatus(res.ok ? { ok: true, msg: 'Address saved successfully.' } : { ok: false, msg: data.error ?? 'Failed to save.' });
    } catch {
      setAddressStatus({ ok: false, msg: 'Could not save. Check your connection and try again.' });
    } finally {
      setAddressLoading(false);
    }
  }

  async function savePassword() {
    setPasswordLoading(true);
    setPasswordStatus(null);
    try {
      const res = await fetch('/api/account/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, confirmPassword }),
      });
      const data = await res.json().catch(() => ({})) as { error?: string };
      if (res.ok) {
        setPasswordStatus({ ok: true, msg: 'Password changed successfully.' });
        setPassword('');
        setConfirmPassword('');
      } else {
        setPasswordStatus({ ok: false, msg: data.error ?? 'Failed to change password.' });
      }
    } catch {
      setPasswordStatus({ ok: false, msg: 'Could not change password. Check your connection and try again.' });
    } finally {
      setPasswordLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="pt-24 pb-16 flex items-center justify-center px-4">
        <div className="w-full max-w-lg">

          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground font-display">My Account</h1>
              <p className="text-sm text-muted-foreground">{email}</p>
            </div>
            <form action="/api/auth/logout" method="POST" className="ml-auto">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </form>
          </div>

          <Tabs defaultValue="orders" className="w-full">
            <TabsList className="grid w-full grid-cols-4 mb-6">
              <TabsTrigger value="orders" className="text-xs sm:text-sm gap-1">
                <Package className="h-3.5 w-3.5 hidden sm:block" /> Orders
              </TabsTrigger>
              <TabsTrigger value="profile" className="text-xs sm:text-sm gap-1">
                <User className="h-3.5 w-3.5 hidden sm:block" /> Profile
              </TabsTrigger>
              <TabsTrigger value="address" className="text-xs sm:text-sm gap-1">
                <MapPin className="h-3.5 w-3.5 hidden sm:block" /> Address
              </TabsTrigger>
              <TabsTrigger value="password" className="text-xs sm:text-sm gap-1">
                <Lock className="h-3.5 w-3.5 hidden sm:block" /> Password
              </TabsTrigger>
            </TabsList>

            {/* Orders Tab */}
            <TabsContent value="orders">
              <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-foreground mb-4">Order History</h2>
                {orders.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-muted-foreground text-sm mb-4">No orders yet</p>
                    <Link
                      href="/products"
                      className="inline-flex items-center justify-center h-10 px-6 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all"
                    >
                      Browse Products
                    </Link>
                  </div>
                ) : (
                  <OrdersList orders={orders} />
                )}
              </div>
            </TabsContent>

            {/* Profile Tab */}
            <TabsContent value="profile">
              <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-foreground mb-4">Personal Details</h2>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email-display" className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5" /> Email
                    </Label>
                    <Input id="email-display" type="email" value={email} disabled className="opacity-60" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name</Label>
                      <Input
                        id="firstName"
                        placeholder="Jane"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input
                        id="lastName"
                        placeholder="Smith"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button onClick={saveProfile} disabled={profileLoading} variant="hero" className="w-full gap-1.5">
                    <Save className="h-4 w-4" />
                    {profileLoading ? 'Saving…' : 'Save Profile'}
                  </Button>
                  {profileStatus && <StatusMsg {...profileStatus} />}
                </div>
              </div>
            </TabsContent>

            {/* Address Tab */}
            <TabsContent value="address">
              <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-foreground mb-4">Shipping Address</h2>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input id="phone" type="tel" placeholder="04XX XXX XXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address1">Address Line 1</Label>
                    <Input id="address1" placeholder="Street address" value={address1} onChange={(e) => setAddress1(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address2">Address Line 2</Label>
                    <Input id="address2" placeholder="Apartment, unit, etc. (optional)" value={address2} onChange={(e) => setAddress2(e.target.value)} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city">City / Suburb</Label>
                      <Input id="city" placeholder="Sydney" value={city} onChange={(e) => setCity(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="state">State</Label>
                      <Input id="state" placeholder="NSW" value={state} onChange={(e) => setState(e.target.value)} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="postcode">Postcode</Label>
                    <Input id="postcode" placeholder="2000" value={postcode} onChange={(e) => setPostcode(e.target.value)} />
                  </div>
                  <Button onClick={saveAddress} disabled={addressLoading} variant="hero" className="w-full gap-1.5">
                    <Save className="h-4 w-4" />
                    {addressLoading ? 'Saving…' : 'Save Address'}
                  </Button>
                  {addressStatus && <StatusMsg {...addressStatus} />}
                </div>
              </div>
            </TabsContent>

            {/* Password Tab */}
            <TabsContent value="password">
              <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-foreground mb-4">Change Password</h2>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="newPassword">New Password</Label>
                    <div className="relative">
                      <Input
                        id="newPassword"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Min. 8 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm New Password</Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showConfirm ? 'text' : 'password'}
                        placeholder="Repeat your password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <Button onClick={savePassword} disabled={passwordLoading} variant="hero" className="w-full gap-1.5">
                    <Lock className="h-4 w-4" />
                    {passwordLoading ? 'Saving…' : 'Change Password'}
                  </Button>
                  {passwordStatus && <StatusMsg {...passwordStatus} />}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
