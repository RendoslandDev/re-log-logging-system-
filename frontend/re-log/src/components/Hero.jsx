import React, { useEffect, useState } from "react";
import _ from "lodash";

const words = [
    "visibility", "monitoring", "tracking", "debugging", "analytics",
    "observability", "events", "exceptions", "insights", "performance",
    "reliability", "errors", "alerts", "stability", "diagnostics"
];


const generateTextLine = () => {
    let line = "";
    const count = Math.floor(Math.random() * 8) + 10;
    for (let i = 0; i < count; i++) {
        line += words[Math.floor(Math.random() * words.length)] + " ";
    }
    return line;
};

export default function Hero() {
    const [textLines, setTextLines] = useState([]);
    const [logs, setLogs] = useState([]);
    const [status, setStatus] = useState("ACTIVE");

    const addLog = (message, type = "info") => {
        const entry = {
            message,
            type,
            time: new Date().toLocaleTimeString(),
        };
        setLogs((prev) => [entry, ...prev.slice(0, 49)]);
    };

    useEffect(() => {
        // Initial text layer setup
        setTextLines(Array.from({ length: 15 }, generateTextLine));

        addLog("Initializing text animation system...");
        addLog("Text animation initialized successfully", "success");
        addLog("15 text layers created and animated");

        window.addEventListener("load", () => {
            addLog("Hero section loaded successfully", "success");
            addLog("All animations initialized");
            addLog("Logger system active and monitoring");
            setStatus("ACTIVE");
        });

        window.addEventListener("error", (e) => {
            addLog(`Runtime error: ${e.message}`, "error");
            setStatus("ERROR");
        });

        // Random updates
        const refreshInterval = setInterval(() => {
            const i = Math.floor(Math.random() * 15);
            setTextLines((prev) => {
                const updated = [...prev];
                updated[i] = generateTextLine();
                return updated;
            });
            addLog("Background text layer refreshed");
        }, 5000);

        const systemMonitor = setInterval(() => {
            const r = Math.random();
            if (r > 0.95) addLog("High CPU usage detected", "warning");
            else if (r > 0.9) addLog("Animation frame rendered at 60fps", "success");
            else if (r > 0.85) addLog("Network request timeout", "error");
            else if (r > 0.8) addLog("User interaction detected");
        }, 8000);

        return () => {
            clearInterval(refreshInterval);
            clearInterval(systemMonitor);
        };
    }, []);

    const clearLogs = () => {
        setLogs([]);
        addLog("Logs cleared successfully");
    };


    return (
        <div className="rounded relative min-h-screen flex flex-col justify-center items-center overflow-hidden bg-gradient-to-br from-[#0a1628] via-[#1a2847] to-[#0f1b35] font-eczar">



            {/* Animated Floating Background */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="w-full h-full flex flex-col justify-center items-center animate-rotateLayer [perspective:1000px]">
                    {textLines.map((line, i) => (
                        <div
                            key={i}
                            className={`text-[11px] tracking-[3px] whitespace-nowrap text-blue-400/30 font-code text-line animate-flow`}
                            style={{ animationDelay: `${i * 0.15}s` }}
                        >
                            {line}
                        </div>
                    ))}
                </div>
            </div>

            {/* Hero Content */}
            <div className="relative z-10 text-center px-8 animate-fadeUp">
                <h1 className="text-6xl md:text-7xl font-grenze font-black  bg-gradient-to-br from-[#9580ff] to-[#80ffea] bg-clip-text text-transparent animate-glowPulse drop-shadow-[0_0_40px_rgba(149,128,255,0.4)]">
                    re-log
                </h1>

                <p className="text-blue-100 text-lg max-w-xl mx-auto mt-4 leading-relaxed opacity-90">
                    Dive into a powerful logging system built to expose every detail behind your site’s behavior. Track events in real-time, pinpoint errors down to the exact file and line, and understand issues before they become problems. Designed for precision and built to grow — with even more intelligent features on the way.
                </p>

            </div>

            {/* Logger Window */}
            <div className="fixed bottom-5 right-5 w-96 max-h-[500px] bg-[#0a1620e6] border border-blue-400/30 rounded-lg backdrop-blur-xl shadow-2xl overflow-hidden z-50">
                <div className="flex justify-between items-center px-4 py-3 border-b border-blue-400/30 bg-gradient-to-br from-purple-400/20 to-teal-300/20">
                    <h3 className="font-grenze text-teal-300 text-lg">System Logger</h3>
                    <button className="text-white border border-white/30 px-3 py-1 rounded text-sm" onClick={clearLogs}>
                        Clear
                    </button>
                </div>

                <div className="overflow-y-auto max-h-[400px] p-4 space-y-3 font-code text-sm">
                    {logs.map((log, i) => (
                        <div
                            key={i}
                            className={`p-2 rounded border-l-4 ${log.type === "success"
                                ? "bg-green-400/10 border-green-500 text-green-300"
                                : log.type === "warning"
                                    ? "bg-yellow-400/10 border-yellow-400 text-yellow-200"
                                    : log.type === "error"
                                        ? "bg-red-400/10 border-red-500 text-red-300"
                                        : "bg-blue-400/10 border-blue-500 text-blue-300"
                                }`}
                        >
                            <div className="opacity-60 text-xs">{log.time}</div>
                            <div>{log.message}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
