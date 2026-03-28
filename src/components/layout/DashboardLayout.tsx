"use client";
import Image from "next/image";
import { useState, useEffect, Fragment } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, usePathname } from "next/navigation";
import { Dialog, Transition, Menu } from "@headlessui/react";
import {
  X,
  Settings,
  Home,
  Menu as MenuIcon,
  Users,
  FileText,
  TrendingUp,
  Folder,
  MoreVertical,
  Building2,
  ClipboardList,
  Mail,
  List,
  CreditCard,
  Palette,
} from "lucide-react";
import Link from "next/link";
import { SUBSCRIPTION_PLANS } from "@/lib/utils/constants";
import { usePlan } from "@/contexts/PlanContext";

interface User {
  id: string;
  email: string;
  user_metadata: {
    full_name?: string;
    department_name?: string;
    role?: string;
  };
}

interface DashboardLayoutProps {
  children: React.ReactNode;
}

// Type for navigation items that can handle both Heroicons and Lucide icons
type IconComponent = React.ComponentType<{
  className?: string;
  "aria-hidden"?: boolean;
}>;

interface NavigationItem {
  name: string;
  href: string;
  icon: IconComponent;
}

const navigation: NavigationItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: Home },
  { name: "Documents", href: "/documents", icon: Folder },
  { name: "Customize", href: "/customize", icon: Palette },
  { name: "Create SOP/SOG", href: "/documents/create/sop-sog", icon: List },
  { name: "Create IAP", href: "/documents/create/iap", icon: FileText },
  {
    name: "Create Pre-Incident",
    href: "/documents/create/pre-incident",
    icon: Building2,
  },
  { name: "Create AAR", href: "/documents/create/aar", icon: ClipboardList },
  { name: "Create Memo", href: "/documents/create/memo", icon: Mail },
];

const adminNavigation: NavigationItem[] = [
  { name: "Users", href: "/admin/users", icon: Users },
  { name: "Analytics", href: "/admin/analytics", icon: TrendingUp },
  { name: "Documents", href: "/admin/documents", icon: FileText },
];

function classNames(...classes: string[]) {
  return classes.filter(Boolean).join(" ");
}

interface UserMenuProps {
  user: User;
  onSignOut: () => void;
}

function UserMenu({ user, onSignOut }: UserMenuProps) {
  const { planType: userPlanType } = usePlan();

  const getPlanDisplayInfo = () => {
    const planData = SUBSCRIPTION_PLANS[userPlanType];
    
    const getPlanColor = (planType: keyof typeof SUBSCRIPTION_PLANS) => {
      switch (planType) {
        case "professional":
          return "text-purple-600";
        case "basic":
          return "text-green-600";
        case "enterprise":
          return "text-blue-600";
        case "expired":
          return "text-red-600";
        case "trial":
        default:
          return "text-blue-400";
      }
    };
    
    const getStatus = (planType: keyof typeof SUBSCRIPTION_PLANS) => {
      switch (planType) {
        case "expired":
          return "Expired";
        case "trial":
          return "Active";
        default:
          return "Active";
      }
    };
    
    return {
      text: planData.name,
      color: getPlanColor(userPlanType),
      status: getStatus(userPlanType),
    };
  };

  const planInfo = getPlanDisplayInfo();

  return (
    <Menu as="div" className="relative">
      <Menu.Button className="w-full rounded-lg cursor-pointer flex items-center justify-between hover:bg-slate-100 transition-colors">
        <div className="flex items-center">
          <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
            <span className="text-sm font-medium text-white">
              {user.user_metadata?.full_name?.[0]?.toUpperCase() ||
                user.email?.[0]?.toUpperCase() ||
                "U"}
            </span>
          </div>
          <div className="ml-2 text-left flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {user.user_metadata?.full_name || "User"}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {user.email}
            </p>
          </div>
        </div>
        <MoreVertical className="h-5 w-5 text-gray-500 flex-shrink-0" />
      </Menu.Button>

      <Transition
        as={Fragment}
        enter="transition ease-out duration-100"
        enterFrom="transform opacity-0 scale-95"
        enterTo="transform opacity-100 scale-100"
        leave="transition ease-in duration-75"
        leaveFrom="transform opacity-100 scale-100"
        leaveTo="transform opacity-0 scale-95"
      >
        <Menu.Items className="absolute bottom-full left-0 right-0 mb-2 origin-bottom rounded-md bg-white py-2 shadow-lg ring-1 ring-gray-900/5 focus:outline-none z-50">
          {/* Subscription Status Header */}
          <div className="px-3 py-2 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <span className={`text-sm font-medium ${planInfo.color}`}>
                {planInfo.text}
              </span>
              <span className="text-xs text-gray-500">
                {planInfo.status}
              </span>
            </div>
            {user.user_metadata?.department_name && (
              <div className="text-xs text-gray-500 mt-1">
                {user.user_metadata.department_name}
              </div>
            )}
          </div>

          <Menu.Item>
            {({ active }) => (
              <Link
                href="/billing"
                className={classNames(
                  active ? "bg-gray-50" : "",
                  "flex items-center px-3 py-2 text-sm text-gray-700"
                )}
              >
                <CreditCard className="h-4 w-4 mr-3 text-gray-400" />
                Billing
              </Link>
            )}
          </Menu.Item>
          <Menu.Item>
            {({ active }) => (
              <Link
                href="/settings"
                className={classNames(
                  active ? "bg-gray-50" : "",
                  "flex items-center px-3 py-2 text-sm text-gray-700"
                )}
              >
                <Settings className="h-4 w-4 mr-3 text-gray-400" />
                Settings
              </Link>
            )}
          </Menu.Item>
          <div className="border-t border-gray-100 my-1" />
          <Menu.Item>
            {({ active }) => (
              <button
                onClick={onSignOut}
                className={classNames(
                  active ? "bg-gray-50" : "",
                  "flex w-full items-center px-3 py-2 text-left text-sm text-gray-700"
                )}
              >
                Sign out
              </button>
            )}
          </Menu.Item>
        </Menu.Items>
      </Transition>
    </Menu>
  );
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setUser(user as User);
      } else {
        router.push("/login");
      }
      setLoading(false);
    };

    getUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        router.push("/login");
      } else if (session?.user) {
        setUser(session.user as User);
      }
    });

    return () => subscription.unsubscribe();
  }, [router, supabase.auth]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };


  const sidebarContent = (
    <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-gray-50 px-4 pb-4">
      <div className="flex-shrink-0 flex items-center justify-center mt-4">
        <Image
          src="/images/FireDocs.png"
          alt="FireDocs Logo"
          width={36}
          height={36}
          className="mr-3"
        />
        <h1 className="text-xl uppercase tracking-[0.3rem] text-secondary font-outfit">
          <span className="text-primary">Fire</span>Docs
        </h1>
      </div>
      <nav className="flex flex-1 flex-col mt-2">
        <div className="flex flex-1 flex-col gap-y-7">
          <div className="-mx-2 space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={classNames(
                    isActive
                      ? "bg-gray-200/75 text-secondary-900"
                      : "text-slate-600 hover:bg-gray-100",
                    "group flex items-center gap-x-3 rounded-md p-2 text-sm font-normal font-outfit uppercase tracking-widest leading-6"
                  )}
                >
                  <Icon
                    className={classNames(
                      isActive ? "text-secondary-900" : "text-gray-500",
                      "h-5 w-5 shrink-0"
                    )}
                    aria-hidden={true}
                  />
                  {item.name}
                </Link>
              );
            })}

            {/* Admin Section - Only show for admin users */}
            {user.user_metadata?.role === "admin" && (
              <div className="mt-2">
                <div className="mt-4 text-xs uppercase font-bold text-primary-500 tracking-wide px-2 mb-2">
                  Admin
                </div>
                {adminNavigation.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;

                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={classNames(
                        isActive
                          ? "bg-gray-200/75 text-secondary-900"
                          : "text-slate-600 hover:bg-gray-100",
                        "group flex items-center gap-x-3 rounded-md p-2 text-sm font-normal leading-6"
                      )}
                    >
                      <Icon
                        className={classNames(
                          isActive ? "text-secondary-900" : "text-gray-500",
                          "h-5 w-5 shrink-0"
                        )}
                        aria-hidden={true}
                      />
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* User Menu in Sidebar */}
          <div className="mt-auto">
            <UserMenu user={user} onSignOut={handleSignOut} />
          </div>
        </div>
      </nav>
    </div>
  );

  return (
    <>
      {/* Mobile sidebar */}
      <Transition.Root show={sidebarOpen} as={Fragment}>
        <Dialog
          as="div"
          className="relative z-50 lg:hidden"
          onClose={setSidebarOpen}
        >
          <Transition.Child
            as={Fragment}
            enter="transition-opacity ease-linear duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity ease-linear duration-300"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-gray-900/80" />
          </Transition.Child>

          <div className="fixed inset-0 flex">
            <Transition.Child
              as={Fragment}
              enter="transition ease-in-out duration-300 transform"
              enterFrom="-translate-x-full"
              enterTo="translate-x-0"
              leave="transition ease-in-out duration-300 transform"
              leaveFrom="translate-x-0"
              leaveTo="-translate-x-full"
            >
              <Dialog.Panel className="relative mr-16 flex w-full max-w-xs flex-1">
                <Transition.Child
                  as={Fragment}
                  enter="ease-in-out duration-300"
                  enterFrom="opacity-0"
                  enterTo="opacity-100"
                  leave="ease-in-out duration-300"
                  leaveFrom="opacity-100"
                  leaveTo="opacity-0"
                >
                  <div className="absolute left-full top-0 flex w-16 justify-center pt-5">
                    <button
                      type="button"
                      className="-m-2.5 p-2.5"
                      onClick={() => setSidebarOpen(false)}
                    >
                      <span className="sr-only">Close sidebar</span>
                      <X
                        className="h-6 w-6 text-white cursor-pointer"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </Transition.Child>
                {sidebarContent}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </Dialog>
      </Transition.Root>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-72 lg:flex-col">
        {sidebarContent}
      </div>

      <div className="lg:pl-72">
        {/* Header */}
        <div className="lg:hidden sticky top-0 z-40 flex h-16 shrink-0 items-center bg-gray-50 px-4 sm:px-6">
          {/* Burger menu - left aligned */}
          <button
            type="button"
            className="-m-2.5 p-2.5 text-gray-700 "
            onClick={() => setSidebarOpen(true)}
          >
            <span className="sr-only">Open sidebar</span>
            <MenuIcon className="h-6 w-6 curosr-pointer" aria-hidden="true" />
          </button>

          {/* Logo - centered */}
          <div className="flex-1 flex items-center justify-center">
            <Image
              src="/images/FireDocs.png"
              alt="FireDocs Logo"
              width={36}
              height={36}
              className="mr-3"
            />
            <h1 className="text-xl uppercase tracking-[0.3rem] text-secondary font-outfit">
              <span className="text-primary">Fire</span>Docs
            </h1>
          </div>

          {/* Empty space to balance the layout */}
          <div className="w-10"></div>
        </div>

        {/* Main content */}
        <main className="py-2 px-2 bg-slate-50">
          <div className="px-4 sm:px-6 lg:px-8 py-6 rounded-lg md:rounded-l-lg bg-white shadow-lg min-h-screen">
            {children}
          </div>
        </main>
      </div>
    </>
  );
}

