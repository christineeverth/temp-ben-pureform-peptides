'use client';

import { useState } from 'react';
import { FileCheck, Download, X, FlaskConical, ShieldCheck, Microscope } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Reveal from '@/components/Reveal';
import { Button } from '@/components/ui/button';

interface Report {
  name: string;
  purity: string;
  method: string;
  date: string;
  file: string;
}

const reports: Report[] = [
  { name: 'Retatrutide 10mg', purity: '99.676%', method: 'HPLC & MS', date: 'January 2026', file: '/lab-reports/retatrutide-10mg.png' },
  { name: 'CJC-1295 (no DAC) 5mg + Ipamorelin 5mg', purity: 'N/A', method: 'HPLC & MS', date: 'March 2026', file: '/lab-reports/cjc1295-ipa.png' },
  { name: 'BPC-157 10mg + TB-500 10mg', purity: 'N/A', method: 'HPLC & MS', date: 'January 2026', file: '/lab-reports/bpc157-tb500.png' },
  { name: 'GHK-Cu 50mg', purity: '99.800%', method: 'HPLC & MS', date: 'February 2026', file: '/lab-reports/ghk-cu.png' },
  { name: 'Melanotan 2 10mg', purity: '99.408%', method: 'HPLC & MS', date: 'April 2025', file: '/lab-reports/melanotan2.png' },
  { name: 'Semax 10mg', purity: '99.691%', method: 'HPLC & MS', date: 'February 2026', file: '/lab-reports/semax-10mg.jpeg' },
  { name: 'Selank 10mg', purity: '99.793%', method: 'HPLC & MS', date: 'March 2026', file: '/lab-reports/selank-10mg.jpeg' },
  { name: 'Tesamorelin 20mg', purity: '99.821%', method: 'HPLC & MS', date: 'January 2026', file: '/lab-reports/tesamorelin-20mg.jpeg' },
  { name: 'Sermorelin 10mg', purity: '99.724%', method: 'HPLC & MS', date: 'January 2026', file: '/lab-reports/sermorelin-10mg.jpeg' },
  { name: 'DSIP 10mg', purity: '99.015%', method: 'HPLC & MS', date: 'February 2026', file: '/lab-reports/dsip-10mg.jpeg' },
  { name: 'NAD+ 500mg', purity: 'N/A', method: 'Qualitative & Quantitative', date: 'March 2026', file: '/lab-reports/nad-500mg.jpeg' },
];

export default function LabReportsPage() {
  const [lightbox, setLightbox] = useState<Report | null>(null);

  const purityReports = reports.filter((r) => r.purity !== 'N/A');
  const avgPurity = (
    purityReports.reduce((acc, r) => acc + parseFloat(r.purity), 0) / purityReports.length
  ).toFixed(2);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <section className="relative pt-24 md:pt-32 pb-20 md:pb-28 overflow-hidden bg-mesh-soft">
          <div className="absolute inset-0 bg-grid-soft opacity-60 pointer-events-none" />
          <div className="container relative max-w-5xl">
            <Reveal className="text-center mb-12 max-w-2xl mx-auto">
              <p className="text-[10.5px] uppercase tracking-[0.28em] font-semibold text-primary mb-3">
                Analytical Documentation
              </p>
              <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground mb-4 leading-[1.1]">
                Per-Lot <span className="text-shimmer">Certificates of Analysis</span>
              </h1>
              <p className="text-muted-foreground">
                Every batch is independently tested by Janoshik Analytical. Browse and download
                the analytical documentation for each lot in our current research catalogue.
              </p>
            </Reveal>

            <Reveal delay={120} className="grid grid-cols-3 gap-3 md:gap-4 mb-10 max-w-2xl mx-auto">
              {[
                { Icon: FlaskConical, num: `${avgPurity}%`, label: 'Avg HPLC Purity' },
                { Icon: Microscope, num: `${reports.length}`, label: 'Active Reports' },
                { Icon: ShieldCheck, num: 'RUO', label: 'Classification' },
              ].map(({ Icon, num, label }) => (
                <div key={label} className="card-premium p-4 text-center">
                  <Icon className="h-4 w-4 text-primary mx-auto mb-2" />
                  <p className="font-display text-xl md:text-2xl font-semibold text-foreground tabular-nums">{num}</p>
                  <p className="mt-1 text-[9px] tracking-[0.2em] uppercase text-muted-foreground">{label}</p>
                </div>
              ))}
            </Reveal>

            <div className="space-y-3">
              {reports.map((report, i) => (
                <Reveal key={report.name} delay={60 + i * 35}>
                  <div className="group card-premium p-4 md:p-5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                        <FileCheck className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground text-sm truncate">{report.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {report.purity !== 'N/A' && (
                            <span className="text-primary font-semibold">{report.purity}</span>
                          )}
                          {report.purity !== 'N/A' && ' · '}
                          {report.method} · {report.date}
                        </p>
                      </div>
                    </div>
                    <button onClick={() => setLightbox(report)} className="shrink-0">
                      <Button variant="outline" size="sm" className="gap-1.5 press">
                        <Download className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">COA</span>
                      </Button>
                    </button>
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal delay={200} className="mt-12">
              <div className="rounded-xl border border-border bg-card/60 p-5 text-center">
                <p className="text-xs text-muted-foreground">
                  All testing conducted by Janoshik Analytical. Need a specific lot report or
                  archived Certificate of Analysis?
                </p>
                <a href="/contact" className="inline-block mt-2 text-[11px] tracking-[0.18em] uppercase font-semibold text-primary hover:text-primary/80 transition-colors">
                  Contact the Lab Team →
                </a>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/80 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative bg-background rounded-2xl overflow-hidden shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Lightbox header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] font-medium text-primary mb-0.5">Certificate of Analysis</p>
                <p className="font-display text-base font-semibold text-foreground">{lightbox.name}</p>
                <p className="text-xs text-muted-foreground">
                  {lightbox.purity !== 'N/A' && `${lightbox.purity} · `}{lightbox.method} · {lightbox.date}
                </p>
              </div>
              <button
                onClick={() => setLightbox(null)}
                className="p-2 rounded-lg hover:bg-muted transition-colors"
              >
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            {/* Image */}
            <div className="overflow-auto flex-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightbox.file}
                alt={`Certificate of Analysis — ${lightbox.name}`}
                className="w-full h-auto"
              />
            </div>

            {/* Download link */}
            <div className="px-5 py-4 border-t border-border shrink-0">
              <a
                href={lightbox.file}
                download
                className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
              >
                <Download className="w-4 h-4" />
                Download COA
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
