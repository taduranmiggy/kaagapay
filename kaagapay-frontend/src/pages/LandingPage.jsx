import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';

const LandingPage = () => {
  const [scrollY, setScrollY] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [isNavScrolled, setIsNavScrolled] = useState(false);

  useEffect(() => {
    setIsVisible(true);
    
    const handleScroll = () => {
      setScrollY(window.scrollY);
      setIsNavScrolled(window.scrollY > 50);
      
      // Update active section based on scroll position
      const sections = ['hero', 'features', 'services', 'facilities', 'testimonials', 'faq', 'contact'];
      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const rect = element.getBoundingClientRect();
          if (rect.top <= 100 && rect.bottom >= 100) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const features = [
    {
      icon: (
        <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
      title: 'Easy Appointment Booking',
      description: 'Schedule your medical appointments with just a few clicks. Never miss an important health checkup.'
    },
    {
      icon: (
        <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      title: 'Digital Health Records',
      description: 'Access your complete medical history anytime, anywhere. Keep all your health information in one secure place.'
    },
    {
      icon: (
        <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      title: 'Real-time Queue Updates',
      description: 'Track your queue position in real-time. Know exactly when it\'s your turn to be seen.'
    },
    {
      icon: (
        <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      title: 'RHU 1 & RHU 2 Support',
      description: 'Seamlessly connect with both Rural Health Units of Malasiqui. Choose RHU 1 (Poblacion) or RHU 2 (Canan Norte) for your appointments.'
    },
    {
      icon: (
        <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      ),
      title: 'Secure & Private',
      description: 'Your health data is protected with enterprise-grade security. We prioritize your privacy and confidentiality.'
    },
    {
      icon: (
        <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      title: 'Senior-Friendly Design',
      description: 'Large fonts, high contrast, and intuitive navigation designed specifically for elderly users.'
    }
  ];

  const testimonials = [
    {
      name: 'Maria Santos',
      role: 'Senior Citizen, Brgy. Poblacion',
      image: null,
      rating: 5,
      text: 'Napakadali gamitin ng Ka-Agapay! Hindi ko na kailangang pumila ng maaga sa RHU. Nakaka-book ako ng appointment mula sa bahay.'
    },
    {
      name: 'Jose Garcia',
      role: 'Father of 3, Brgy. Canan Norte',
      image: null,
      rating: 5,
      text: 'As a working parent, this app saved me so much time. I can schedule my children\'s vaccinations without missing work.'
    },
    {
      name: 'Dr. Ana Reyes',
      role: 'Municipal Health Officer',
      image: null,
      rating: 5,
      text: 'Ka-Agapay has transformed how we deliver healthcare services. Patient management is now more efficient and organized.'
    },
    {
      name: 'Lola Ising',
      role: 'PWD, Brgy. Tobor',
      image: null,
      rating: 5,
      text: 'Malaking tulong ang queue system. Alam ko kung kelan ako pupunta kaya hindi ako napapagod sa paghihintay.'
    }
  ];

  const faqs = [
    {
      question: 'How do I create an account on Ka-Agapay?',
      answer: 'Click the "Get Started" button and fill out the registration form with your name, email, phone number, and preferred RHU. You\'ll receive a confirmation email to verify your account.'
    },
    {
      question: 'Is Ka-Agapay free to use?',
      answer: 'Yes! Ka-Agapay is a free public service provided by the Municipal Government of Malasiqui to all residents. There are no fees for using the platform.'
    },
    {
      question: 'Can I book appointments for my family members?',
      answer: 'Yes, you can book appointments for family members. During the booking process, you can specify whether the appointment is for yourself or a dependent family member.'
    },
    {
      question: 'What services can I access through Ka-Agapay?',
      answer: 'You can access appointment booking, view your health records, check queue status, receive SMS notifications, and access telemedicine consultations when available.'
    },
    {
      question: 'Is my health information secure?',
      answer: 'Absolutely. Ka-Agapay complies with the Data Privacy Act of 2012 (RA 10173). Your health records are encrypted and only accessible to authorized healthcare personnel.'
    },
    {
      question: 'What if I need to cancel or reschedule my appointment?',
      answer: 'You can cancel or reschedule appointments from your dashboard at least 24 hours before the scheduled time. This helps us accommodate other patients who need the slot.'
    }
  ];

  const steps = [
    {
      number: '1',
      title: 'Create Account',
      description: 'Sign up with your basic information to get started'
    },
    {
      number: '2',
      title: 'Book Appointment',
      description: 'Choose your preferred date, time, and health center'
    },
    {
      number: '3',
      title: 'Get Confirmation',
      description: 'Receive instant confirmation and appointment details'
    },
    {
      number: '4',
      title: 'Visit Health Center',
      description: 'Arrive at your scheduled time and check your queue status'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-primary-50 to-secondary-50">
      {/* Navigation Bar */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isNavScrolled ? 'bg-white/95 backdrop-blur-md shadow-md' : 'bg-white/80 backdrop-blur-sm'}`}>
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 cursor-pointer" onClick={() => scrollToSection('hero')}>
              <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-lg flex items-center justify-center shadow-lg">
                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">Ka-Agapay</h1>
                <p className="text-xs text-gray-600">RHU 1 &amp; 2 Malasiqui</p>
              </div>
            </div>
            
            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center space-x-1">
              {[
                { id: 'features', label: 'Features' },
                { id: 'services', label: 'Services' },
                { id: 'facilities', label: 'Facilities' },
                { id: 'testimonials', label: 'Testimonials' },
                { id: 'faq', label: 'FAQ' },
                { id: 'contact', label: 'Contact' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollToSection(item.id)}
                  className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-all ${
                    activeSection === item.id
                      ? 'text-primary-600 bg-primary-50'
                      : 'text-gray-600 hover:text-primary-600 hover:bg-gray-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center space-x-3">
              <Link
                to="/login"
                className="px-4 py-1.5 text-primary-600 hover:text-primary-700 font-medium transition-colors text-sm"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-1.5 bg-gradient-to-r from-primary-500 to-secondary-500 text-white rounded-lg hover:from-primary-600 hover:to-secondary-600 font-medium shadow-lg hover:shadow-xl transition-all transform hover:scale-105 text-sm"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section id="hero" className="relative pt-24 pb-16 px-6 overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div 
            className="absolute top-20 left-10 w-72 h-72 bg-primary-200/30 rounded-full blur-3xl animate-float"
            style={{ animationDelay: '0s' }}
          ></div>
          <div 
            className="absolute top-40 right-20 w-96 h-96 bg-secondary-200/30 rounded-full blur-3xl animate-float"
            style={{ animationDelay: '2s' }}
          ></div>
          <div 
            className="absolute bottom-20 left-1/3 w-80 h-80 bg-accent-200/30 rounded-full blur-3xl animate-float"
            style={{ animationDelay: '4s' }}
          ></div>
        </div>

        <div className="container mx-auto max-w-6xl relative z-10">
          <div className={`text-center transform transition-all duration-1000 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <div className="inline-flex items-center gap-2 mb-3 px-3 py-1.5 bg-primary-100 text-primary-700 rounded-full text-xs font-medium animate-fadeInUp">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              RHU 1 &amp; RHU 2 &mdash; Now Accepting Online Appointments
            </div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-4 leading-tight">
              Your Health, Our <span className="bg-gradient-to-r from-primary-600 to-secondary-600 bg-clip-text text-transparent">Priority</span>
            </h1>
            <p className="text-base md:text-lg text-gray-600 mb-6 max-w-2xl mx-auto leading-relaxed">
              Ka-Agapay is the official health service hub of the Rural Health Units of Malasiqui, Pangasinan. Book appointments, access digital health records, and track your queue &mdash; all in one place.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center mb-8">
              <Link
                to="/register"
                className="group px-6 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 text-white rounded-xl hover:from-primary-600 hover:to-secondary-600 font-semibold text-sm shadow-xl hover:shadow-2xl transition-all transform hover:scale-105 animate-fadeInUp flex items-center gap-2"
                style={{ animationDelay: '200ms' }}
              >
                Get Started Free
                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
              <Link
                to="/login"
                className="px-6 py-3 bg-white text-primary-600 rounded-xl hover:bg-gray-50 font-semibold text-sm shadow-lg hover:shadow-xl transition-all transform hover:scale-105 border-2 border-primary-200 animate-fadeInUp"
                style={{ animationDelay: '400ms' }}
              >
                I Have an Account
              </Link>
            </div>
            
            {/* Trust Badges */}
            <div className="flex flex-wrap justify-center gap-4 md:gap-8 text-sm text-gray-500 animate-fadeInUp" style={{ animationDelay: '600ms' }}>
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span>RA 10173 Compliant</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                <span>Mobile Friendly</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>144K+ Residents Served</span>
              </div>
            </div>
          </div>

          {/* Hero Image/Illustration */}
          <div className={`mt-10 transform transition-all duration-1000 delay-300 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <div className="relative mx-auto max-w-4xl">
              {/* Decorative elements */}
              <div className="absolute -top-4 -left-4 w-24 h-24 bg-primary-200/50 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-4 -right-4 w-32 h-32 bg-secondary-200/50 rounded-full blur-2xl"></div>
              
              <div className="bg-white rounded-2xl shadow-2xl p-8 border border-gray-100 relative">
                {/* Live indicator */}
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 px-4 py-1 bg-green-500 text-white text-xs font-medium rounded-full flex items-center gap-2">
                  <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                  Live Dashboard Preview
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Mini preview card 1 */}
                  <div className="bg-gradient-to-br from-primary-50 to-primary-100 rounded-xl p-5 transform hover:scale-105 transition-all hover:shadow-lg cursor-pointer group">
                    <div className="text-primary-600 mb-3 group-hover:scale-110 transition-transform">
                      <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <h3 className="font-bold text-gray-800 mb-1">Appointments</h3>
                    <p className="text-sm text-gray-600">Book & manage schedules</p>
                    <div className="mt-3 flex items-center text-xs text-primary-600 font-medium">
                      <span>View Calendar</span>
                      <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                  {/* Mini preview card 2 */}
                  <div className="bg-gradient-to-br from-secondary-50 to-secondary-100 rounded-xl p-5 transform hover:scale-105 transition-all hover:shadow-lg cursor-pointer group">
                    <div className="text-secondary-600 mb-3 group-hover:scale-110 transition-transform">
                      <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <h3 className="font-bold text-gray-800 mb-1">Health Records</h3>
                    <p className="text-sm text-gray-600">Digital medical history</p>
                    <div className="mt-3 flex items-center text-xs text-secondary-600 font-medium">
                      <span>View Records</span>
                      <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                  {/* Mini preview card 3 */}
                  <div className="bg-gradient-to-br from-accent-50 to-accent-100 rounded-xl p-5 transform hover:scale-105 transition-all hover:shadow-lg cursor-pointer group">
                    <div className="text-accent-600 mb-3 group-hover:scale-110 transition-transform">
                      <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h3 className="font-bold text-gray-800 mb-1">Queue Status</h3>
                    <p className="text-sm text-gray-600">Real-time position updates</p>
                    <div className="mt-3 flex items-center text-xs text-accent-600 font-medium">
                      <span>Check Queue</span>
                      <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-12 px-6 bg-white scroll-mt-16">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
              Why Choose Ka-Agapay?
            </h2>
            <p className="text-base text-gray-600 max-w-2xl mx-auto">
              Everything you need to manage your health in one powerful platform
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="group bg-gradient-to-br from-gray-50 to-white p-6 rounded-xl border border-gray-200 hover:border-primary-300 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1"
                style={{ 
                  animation: `fadeInUp 0.6s ease-out ${index * 0.1}s both`,
                  opacity: 0 
                }}
              >
                <div className="text-primary-600 mb-3 transform group-hover:scale-110 transition-transform">
                  {feature.icon}
                </div>
                <h3 className="text-base font-bold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-12 px-6 bg-gradient-to-br from-primary-50 to-secondary-50">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
              How It Works
            </h2>
            <p className="text-base text-gray-600 max-w-2xl mx-auto">
              Get started with Ka-Agapay in four simple steps
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((step, index) => (
              <div
                key={index}
                className="relative bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1"
              >
                <div className="absolute -top-4 left-6 w-10 h-10 bg-gradient-to-br from-primary-500 to-secondary-500 text-white rounded-full flex items-center justify-center text-lg font-bold shadow-lg">
                  {step.number}
                </div>
                <div className="pt-3">
                  <h3 className="text-base font-bold text-gray-900 mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-1/2 -right-4 transform -translate-y-1/2">
                    <svg className="w-8 h-8 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Malasiqui Section */}
      <section id="about" className="py-12 px-6 bg-white">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
              About Malasiqui
            </h2>
            <p className="text-base text-gray-600 max-w-3xl mx-auto">
              Serving the municipality of Malasiqui since 1671 &mdash; one of the largest towns in Pangasinan
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <p className="text-gray-700 leading-relaxed mb-4">
                Malasiqui is a first-class municipality in the province of Pangasinan, Ilocos Region (Region I), Philippines. 
                Founded on January 22, 1671, it is one of the oldest and most populous municipalities in the province with 
                a population of <strong>144,344</strong> (2024 census) spread across <strong>73 barangays</strong> covering 
                <strong>131.37 km²</strong> of land.
              </p>
              <p className="text-gray-700 leading-relaxed mb-4">
                The municipality operates two Rural Health Units (RHU 1 &amp; RHU 2) to provide accessible primary healthcare 
                services to all residents. These facilities serve as the frontline of public health, offering preventive care, 
                maternal and child health services, immunization programs, and management of common illnesses.
              </p>
              <p className="text-gray-700 leading-relaxed">
                Ka-Agapay was developed to modernize healthcare delivery in Malasiqui &mdash; making appointment booking, 
                health record management, and queue tracking easier for the community.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gradient-to-br from-primary-50 to-primary-100 p-5 rounded-xl text-center">
                <div className="text-2xl md:text-3xl font-bold text-primary-700">144,344</div>
                <div className="text-xs text-primary-600 mt-1">Population (2024)</div>
              </div>
              <div className="bg-gradient-to-br from-secondary-50 to-secondary-100 p-5 rounded-xl text-center">
                <div className="text-2xl md:text-3xl font-bold text-secondary-700">73</div>
                <div className="text-xs text-secondary-600 mt-1">Barangays Served</div>
              </div>
              <div className="bg-gradient-to-br from-accent-50 to-accent-100 p-5 rounded-xl text-center">
                <div className="text-2xl md:text-3xl font-bold text-accent-700">2</div>
                <div className="text-xs text-accent-600 mt-1">Rural Health Units</div>
              </div>
              <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-5 rounded-xl text-center">
                <div className="text-2xl md:text-3xl font-bold text-emerald-700">355</div>
                <div className="text-xs text-emerald-600 mt-1">Years of History</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Health Services Section */}
      <section id="services" className="py-12 px-6 bg-gradient-to-br from-primary-50 to-secondary-50 scroll-mt-16">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
              Health Services Offered
            </h2>
            <p className="text-base text-gray-600 max-w-2xl mx-auto">
              Comprehensive primary healthcare services available at RHU 1 &amp; RHU 2 Malasiqui
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { title: 'General Consultation', desc: 'Outpatient medical consultation and diagnosis for common illnesses and health concerns.', icon: <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg> },
              { title: 'Prenatal & Postnatal Care', desc: 'Complete maternal health services including checkups, supplements, and delivery assistance.', icon: <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg> },
              { title: 'Immunization / Vaccination', desc: 'Expanded Program on Immunization (EPI) for infants, children, and adults — including COVID-19 boosters.', icon: <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg> },
              { title: 'Family Planning', desc: 'Counseling and provision of family planning methods including pills, injectables, IUD, and implants.', icon: <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg> },
              { title: 'Tuberculosis (TB-DOTS)', desc: 'Free TB screening, treatment, and Directly Observed Therapy Short-course program.', icon: <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg> },
              { title: 'Animal Bite Treatment', desc: 'Anti-rabies vaccination and wound management for animal bite cases.', icon: <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg> },
              { title: 'Dental Services', desc: 'Basic dental care including tooth extraction, oral prophylaxis, and dental health education.', icon: <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> },
              { title: 'Laboratory & Diagnostics', desc: 'Basic lab tests including blood chemistry, urinalysis, fecalysis, and sputum examination.', icon: <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg> },
              { title: 'Nutrition Program', desc: 'Supplementary feeding, nutrition counseling, and growth monitoring for children and pregnant women.', icon: <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" /></svg> },
              { title: 'Newborn Screening', desc: 'Mandatory screening for metabolic and genetic disorders within the first 48 hours of a newborn\'s life.', icon: <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> },
              { title: 'Senior Citizen Health', desc: 'Priority health services, free medicines, and annual medical checkups for senior citizens.', icon: <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg> },
              { title: 'PhilHealth & Insurance', desc: 'Assistance with PhilHealth enrollment, claims processing, and benefits availment.', icon: <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg> },
            ].map((service, index) => (
              <div key={index} className="bg-white p-5 rounded-xl border border-gray-200 hover:border-primary-300 hover:shadow-md transition-all duration-300">
                <div className="text-primary-600 mb-2">{service.icon}</div>
                <h3 className="text-sm font-bold text-gray-900 mb-1">{service.title}</h3>
                <p className="text-xs text-gray-600 leading-relaxed">{service.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RHU Facilities Section */}
      <section id="facilities" className="py-12 px-6 bg-white scroll-mt-16">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
              Our Facilities
            </h2>
            <p className="text-base text-gray-600 max-w-2xl mx-auto">
              Two Rural Health Units strategically located to serve all 73 barangays of Malasiqui
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* RHU 1 */}
            <div className="bg-gradient-to-br from-primary-50 to-white p-6 rounded-2xl border-2 border-primary-200 hover:border-primary-400 transition-colors">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                  1
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Rural Health Unit 1</h3>
                  <p className="text-xs text-primary-600 font-medium">Main Health Center</p>
                </div>
              </div>
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-primary-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  <span>Poblacion, Malasiqui, Pangasinan</span>
                </div>
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-primary-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <span>Monday &ndash; Friday: 8:00 AM &ndash; 5:00 PM</span>
                </div>
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-primary-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                  <span>(075) 522-6095</span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-primary-100">
                <p className="text-xs text-gray-500"><strong>Coverage:</strong> Poblacion, Canan Norte, Canan Sur, Bacundao Este, Bacundao Weste, Bolaoit, Tobor, Goliman, Gomez, San Julian, and nearby barangays</p>
              </div>
            </div>

            {/* RHU 2 */}
            <div className="bg-gradient-to-br from-secondary-50 to-white p-6 rounded-2xl border-2 border-secondary-200 hover:border-secondary-400 transition-colors">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-secondary-500 to-secondary-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                  2
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Rural Health Unit 2</h3>
                  <p className="text-xs text-secondary-600 font-medium">Extension Health Center</p>
                </div>
              </div>
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-secondary-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  <span>Brgy. Canan Norte, Malasiqui, Pangasinan</span>
                </div>
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-secondary-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <span>Monday &ndash; Friday: 8:00 AM &ndash; 5:00 PM</span>
                </div>
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-secondary-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                  <span>(075) 522-6096</span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-secondary-100">
                <p className="text-xs text-gray-500"><strong>Coverage:</strong> Canan Norte, Canan Sur, Alacan, Aliaga, Apaya, Asin Este, Asin Weste, Balite, Bawer, Bongar, Butao, Cabatling, and surrounding barangays</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 px-6 bg-gradient-to-br from-primary-600 to-secondary-600 text-white">
        <div className="container mx-auto max-w-6xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold mb-1">144K+</div>
              <div className="text-sm text-primary-100">Residents Served</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold mb-1">73</div>
              <div className="text-sm text-primary-100">Barangays Covered</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold mb-1">2</div>
              <div className="text-sm text-primary-100">Health Facilities</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold mb-1">12+</div>
              <div className="text-sm text-primary-100">Health Programs</div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-16 px-6 bg-gradient-to-br from-gray-50 to-white scroll-mt-16">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <div className="inline-block mb-3 px-4 py-1.5 bg-primary-100 text-primary-700 rounded-full text-sm font-medium">
              Community Feedback
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
              What Our Users Say
            </h2>
            <p className="text-base text-gray-600 max-w-2xl mx-auto">
              Real stories from Malasiqui residents using Ka-Agapay
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {testimonials.map((testimonial, index) => (
              <div
                key={index}
                className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-primary-400 to-secondary-400 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                    {testimonial.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-bold text-gray-900">{testimonial.name}</h4>
                      <div className="flex">
                        {[...Array(testimonial.rating)].map((_, i) => (
                          <svg key={i} className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-primary-600 font-medium mb-3">{testimonial.role}</p>
                    <p className="text-gray-700 text-sm leading-relaxed italic">"{testimonial.text}"</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <p className="text-sm text-gray-500">
              Join thousands of satisfied Malasiqui residents using Ka-Agapay
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-16 px-6 bg-white scroll-mt-16">
        <div className="container mx-auto max-w-3xl">
          <div className="text-center mb-12">
            <div className="inline-block mb-3 px-4 py-1.5 bg-secondary-100 text-secondary-700 rounded-full text-sm font-medium">
              Have Questions?
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
              Frequently Asked Questions
            </h2>
            <p className="text-base text-gray-600">
              Find answers to common questions about Ka-Agapay
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="border border-gray-200 rounded-xl overflow-hidden hover:border-primary-300 transition-colors"
              >
                <button
                  onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                  className="w-full flex items-center justify-between p-5 text-left bg-white hover:bg-gray-50 transition-colors"
                >
                  <span className="font-semibold text-gray-900 pr-4">{faq.question}</span>
                  <svg
                    className={`w-5 h-5 text-primary-600 flex-shrink-0 transition-transform duration-300 ${expandedFaq === index ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                <div
                  className={`overflow-hidden transition-all duration-300 ${expandedFaq === index ? 'max-h-96' : 'max-h-0'}`}
                >
                  <div className="p-5 pt-0 text-gray-600 leading-relaxed">
                    {faq.answer}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center p-6 bg-gradient-to-br from-primary-50 to-secondary-50 rounded-2xl">
            <p className="text-gray-700 mb-3">
              Still have questions? We're here to help!
            </p>
            <a
              href="tel:0755226095"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              Call RHU Hotline
            </a>
          </div>
        </div>
      </section>

      {/* Contact / Location Section */}
      <section id="contact" className="py-12 px-6 bg-white scroll-mt-16">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
              Visit Us
            </h2>
            <p className="text-base text-gray-600 max-w-2xl mx-auto">
              Need assistance? Visit any of our facilities or contact us
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-gray-50 p-5 rounded-xl text-center hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h3 className="font-bold text-gray-900 mb-1 text-sm">Address</h3>
              <p className="text-xs text-gray-600">Municipal Hall Compound,<br />Poblacion, Malasiqui,<br />Pangasinan 2421</p>
            </div>
            <div className="bg-gray-50 p-5 rounded-xl text-center hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </div>
              <h3 className="font-bold text-gray-900 mb-1 text-sm">Phone</h3>
              <p className="text-xs text-gray-600">RHU 1: (075) 522-6095<br />RHU 2: (075) 522-6096<br />Municipal Hall: (075) 523-4567</p>
            </div>
            <div className="bg-gray-50 p-5 rounded-xl text-center hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="font-bold text-gray-900 mb-1 text-sm">Operating Hours</h3>
              <p className="text-xs text-gray-600">Monday &ndash; Friday: 8:00 AM &ndash; 5:00 PM<br />Saturday: 8:00 AM &ndash; 12:00 PM<br />Sunday &amp; Holidays: Closed</p>
            </div>
          </div>

          {/* CTA */}
          <div className="bg-gradient-to-br from-primary-500 to-secondary-500 rounded-2xl p-8 text-center text-white shadow-xl">
            <h2 className="text-2xl md:text-3xl font-bold mb-4">
              Ready to Get Started?
            </h2>
            <p className="text-base mb-6 text-primary-50">
              Join the community of Malasiqui residents using Ka-Agapay for smarter healthcare
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to="/register"
                className="px-6 py-2.5 bg-white text-primary-600 rounded-lg hover:bg-gray-100 font-semibold text-sm shadow-lg hover:shadow-xl transition-all transform hover:scale-105"
              >
                Create Free Account
              </Link>
              <Link
                to="/login"
                className="px-6 py-2.5 bg-primary-700 text-white rounded-lg hover:bg-primary-800 font-semibold text-sm shadow-lg hover:shadow-xl transition-all transform hover:scale-105"
              >
                Login Now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-6 bg-gray-900 text-gray-300">
        <div className="container mx-auto max-w-6xl">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Brand */}
            <div className="md:col-span-1">
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Ka-Agapay</h3>
                  <p className="text-xs text-gray-400">Health Service Hub</p>
                </div>
              </div>
              <p className="text-sm text-gray-400 leading-relaxed">
                Modernizing healthcare delivery in Malasiqui, Pangasinan through digital innovation.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-white font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm">
                <li><button onClick={() => scrollToSection('features')} className="hover:text-primary-400 transition-colors">Features</button></li>
                <li><button onClick={() => scrollToSection('services')} className="hover:text-primary-400 transition-colors">Services</button></li>
                <li><button onClick={() => scrollToSection('facilities')} className="hover:text-primary-400 transition-colors">Facilities</button></li>
                <li><button onClick={() => scrollToSection('faq')} className="hover:text-primary-400 transition-colors">FAQ</button></li>
              </ul>
            </div>

            {/* Contact Info */}
            <div>
              <h4 className="text-white font-semibold mb-4">Contact Us</h4>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  (075) 522-6095
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  rhu@malasiqui.gov.ph
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-primary-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span>Municipal Hall, Poblacion,<br />Malasiqui, Pangasinan 2421</span>
                </li>
              </ul>
            </div>

            {/* Hours */}
            <div>
              <h4 className="text-white font-semibold mb-4">Operating Hours</h4>
              <ul className="space-y-2 text-sm">
                <li className="flex justify-between">
                  <span>Monday - Friday</span>
                  <span className="text-primary-400">8AM - 5PM</span>
                </li>
                <li className="flex justify-between">
                  <span>Saturday</span>
                  <span className="text-primary-400">8AM - 12PM</span>
                </li>
                <li className="flex justify-between">
                  <span>Sunday</span>
                  <span className="text-gray-500">Closed</span>
                </li>
              </ul>
              <div className="mt-4 flex gap-3">
                <a href="#" className="w-8 h-8 bg-gray-800 hover:bg-primary-600 rounded-full flex items-center justify-center transition-colors">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs text-gray-500">
              Ka-Agapay Health Service Hub &mdash; RHU 1 & 2 Malasiqui, Pangasinan &copy; 2026. All rights reserved.
            </p>
            <div className="flex items-center gap-4 text-xs">
              <Link to="/privacy" className="text-gray-500 hover:text-primary-400 transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="text-gray-500 hover:text-primary-400 transition-colors">Terms of Service</Link>
              <span className="text-gray-500">Developed by <span className="text-primary-400 font-semibold">Team Atreus</span></span>
            </div>
          </div>
        </div>
      </footer>

      {/* Scroll to Top Button */}
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className={`fixed bottom-6 right-6 w-12 h-12 bg-primary-600 hover:bg-primary-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all duration-300 z-40 ${
          scrollY > 400 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
        aria-label="Scroll to top"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      </button>
    </div>
  );
};

export default LandingPage;
