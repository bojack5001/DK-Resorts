import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Phone, Mail, Clock, Sparkles } from 'lucide-react';
import { saveDBContactMessage } from '../lib/db';
import Royal3DCanvas from '../components/motion/Royal3DCanvas';
import Tilt3DCard from '../components/motion/Tilt3DCard';
import { Reveal3D } from '../components/motion/Reveal3D';

// ─── Contact Form with Supabase integration ───────────────────
const ContactForm = () => {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [status, setStatus] = useState('idle'); // idle | loading | success | error

  const handleChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('loading');
    try {
      await saveDBContactMessage({
        name:    form.name,
        email:   form.email,
        subject: form.subject,
        message: form.message,
      });
      setStatus('success');
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      console.error('[Contact] submit error:', err);
      setStatus('error');
    }
  };

  return (
    <Reveal3D immediate direction="right">
      <div className="bg-white p-10 shadow-2xl border border-secondary/20 rounded-2xl">
        <h3 className="text-2xl font-heading font-bold mb-8 text-primary">Send a Message</h3>

      {status === 'success' && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
          ✅ Thank you! Your message has been sent. We will get back to you shortly.
        </div>
      )}
      {status === 'error' && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          ❌ Something went wrong. Please try again or call us directly.
        </div>
      )}

      <form className="space-y-6" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Name</label>
            <input
              type="text" name="name" required
              value={form.name} onChange={handleChange}
              className="w-full border-b border-gray-200 focus:border-secondary outline-none py-3"
              placeholder="Your Name"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Email</label>
            <input
              type="email" name="email" required
              value={form.email} onChange={handleChange}
              className="w-full border-b border-gray-200 focus:border-secondary outline-none py-3"
              placeholder="Your Email"
            />
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Subject</label>
          <input
            type="text" name="subject"
            value={form.subject} onChange={handleChange}
            className="w-full border-b border-gray-200 focus:border-secondary outline-none py-3"
            placeholder="How can we help?"
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Message</label>
          <textarea
            name="message" required
            value={form.message} onChange={handleChange}
            className="w-full border-b border-gray-200 focus:border-secondary outline-none py-3 h-32"
            placeholder="Your Message..."
          />
        </div>
        <button
          type="submit"
          disabled={status === 'loading'}
          className="w-full btn-primary py-4 disabled:opacity-60"
        >
          {status === 'loading' ? 'Sending...' : 'Send Message'}
        </button>
      </form>
      </div>
    </Reveal3D>
  );
};

const Contact = () => {
  return (
    <div className="pt-20 pb-20">
      <section className="relative overflow-hidden bg-primary py-20 text-white text-center mb-4">
        <Royal3DCanvas variant="subtle" className="opacity-65" />
        <div className="relative z-10 max-w-3xl mx-auto px-4">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/20 border border-secondary/40 text-secondary font-bold uppercase tracking-[0.3em] text-xs mb-4 backdrop-blur-sm"
          >
            <Sparkles size={13} /> Concierge &amp; Direct Support
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-4xl md:text-6xl font-heading font-bold mb-4 drop-shadow-xl"
          >
            Get in Touch
          </motion.h1>
          <p className="text-gray-200 text-sm md:text-base max-w-xl mx-auto">
            Whether you have a question about our rooms, want to book Nakshatra Hall 1 or 2, or simply want to say hello, our team is ready 24/7.
          </p>
        </div>
      </section>

      <div className="section-container">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
          <Reveal3D immediate direction="left" className="space-y-8">
            <div className="space-y-5">
              <Tilt3DCard intensity={4} className="rounded-xl">
                <div className="flex items-start gap-5 bg-white p-5 rounded-xl border border-gray-100 shadow-sm hover:border-secondary/40 transition-colors">
                  <div className="bg-secondary/10 p-4 text-secondary rounded-xl shrink-0">
                    <MapPin size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-primary mb-1">Our Location</h4>
                    <a
                      href="https://maps.app.goo.gl/Lu84a8a5iCgT2rEd9?g_st=ac"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-gray-500 hover:text-secondary transition-colors"
                    >
                      No 202/2, PONNIYAMMAN, Kovil Street, KOLLAIMEDU VP MAHAL Backside, Vanjur, Vellore - 632006
                    </a>
                  </div>
                </div>
              </Tilt3DCard>
              <Tilt3DCard intensity={4} className="rounded-xl">
                <div className="flex items-start gap-5 bg-white p-5 rounded-xl border border-gray-100 shadow-sm hover:border-secondary/40 transition-colors">
                  <div className="bg-secondary/10 p-4 text-secondary rounded-xl shrink-0">
                    <Phone size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-primary mb-1">Phone Number</h4>
                    <a href="tel:+919489455977" className="text-sm text-gray-500 hover:text-secondary transition-colors">+91 9489455977</a>
                  </div>
                </div>
              </Tilt3DCard>
              <Tilt3DCard intensity={4} className="rounded-xl">
                <div className="flex items-start gap-5 bg-white p-5 rounded-xl border border-gray-100 shadow-sm hover:border-secondary/40 transition-colors">
                  <div className="bg-secondary/10 p-4 text-secondary rounded-xl shrink-0">
                    <Mail size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-primary mb-1">Email Address</h4>
                    <a href="mailto:dkstarresorts@gmail.com" className="text-sm text-gray-500 hover:text-secondary transition-colors">dkstarresorts@gmail.com</a>
                  </div>
                </div>
              </Tilt3DCard>
              <Tilt3DCard intensity={4} className="rounded-xl">
                <div className="flex items-start gap-5 bg-white p-5 rounded-xl border border-gray-100 shadow-sm hover:border-secondary/40 transition-colors">
                  <div className="bg-secondary/10 p-4 text-secondary rounded-xl shrink-0">
                    <Clock size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-primary mb-1">Working Hours</h4>
                    <p className="text-sm text-gray-500">24/7 Front Desk Support</p>
                  </div>
                </div>
              </Tilt3DCard>
            </div>
          </Reveal3D>

          <ContactForm />
        </div>

        {/* Map Section */}
        <Reveal3D direction="up" className="mt-20 h-[450px] bg-gray-100 border border-secondary/20 rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-shadow duration-300">
          <iframe
            src="https://maps.google.com/maps?q=Dk%20Star%20Resorts,%20No%20202/2,%20PONNIYAMMAN%20Kovil%20Street,%20VP%20MAHAL%20Backside,%20KOLLAIMEDU,%20Vanjur,%20Vellore,%20Tamil%20Nadu%20632006&z=16&ie=UTF8&iwloc=&output=embed"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen=""
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title="DK Star Resorts Location"
          ></iframe>
        </Reveal3D>
      </div>
    </div>
  );
};

export default Contact;
