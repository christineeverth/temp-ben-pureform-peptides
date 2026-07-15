export function Disclaimer() {
  return (
    <section className="py-8 px-4">
      <div className="max-w-5xl mx-auto border border-border rounded-2xl p-8 md:p-10 bg-card shadow-sm">
        <p className="font-bold text-foreground text-base mb-3 flex items-center gap-2 tracking-wide">
          <span className="inline-block w-3 h-3 rounded-full bg-foreground" />
          DISCLAIMER
        </p>
        <p className="text-muted-foreground text-[15px] leading-relaxed">
          All peptide compounds offered are of premium quality and intended solely for research purposes. None of the statements made on this site or blog have been reviewed by the TGA (Therapeutic Goods Administration) or any international regulatory body. These statements and products have not been evaluated by the U.S. Food and Drug Administration (FDA) and are not intended to diagnose, treat, cure, or prevent any disease or condition. They are strictly for research use only.
        </p>
      </div>
    </section>
  );
}

export default Disclaimer;
