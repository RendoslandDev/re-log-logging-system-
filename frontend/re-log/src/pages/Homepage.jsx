import { useEffect, useState } from "react";
import Header from "../components/Header";
import Hero from "../components/Hero";

const generateTextLine = () => {
    let line = "";
    const count = Math.floor(Math.random() * 8) + 10;
    for (let i = 0; i < count; i++) {
        // line += words[Math.floor(Math.random() * words.length)] + " ";
    }
    return line;
};

export default function Homepage( {onNavigate}) {
    const [textLines, setTextLines] = useState([]);
    const [status, setStatus] = useState("ACTIVE");
    const [logs, setLogs] = useState([]);



    const addLog = (message, type = "info", menance) => {
        const entry = {
            menance,
            message,
            type,
            time: new Date().toLocaleTimeString(),
        };
        setLogs((prev) => [entry, ...prev.slice(0, 49)]);
    }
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
        // const refreshInterval = setInterval(() => {
        //     const i = Math.floor(Math.random() * 15);
        //     setTextLines((prev) => {
        //         const updated = [...prev];
        //         updated[i] = generateTextLine();
        //         return updated;
        //     });
        //     addLog("Background text layer refreshed");
        // }, 5000);

        const systemMonitor = setInterval(() => {
            const r = Math.random();
            if (r > 0.95) addLog("High CPU usage detected", "warning");
            else if (r > 0.9) addLog("Animation frame rendered at 60fps", "success");
            else if (r > 0.85) addLog("Network request timeout", "error");
            else if (r > 0.8) addLog("User interaction detected");
        }, 8000);

        return () => {
            // clearInterval(refreshInterval);
            clearInterval(systemMonitor);
        };
    }, []);



    const clearLogs = () => {
        setLogs([]);
        addLog("Logs cleared successfully");
    };

    const handleAction = (type) => {
        addLog(`User clicked ${type} button`);

        if (type === "primary") {
            addLog("Primary action initiated", "success");
            setStatus("LOADING");
            setTimeout(() => {
                addLog("Primary action completed successfully", "success");
                setStatus("ACTIVE");
            }, 2000);
        } else {
            addLog("Secondary action initiated");
            addLog("Feature in development", "warning");
        }
    };
    return (
        <>

            <section className="bg-gradient-to-br from-[#0a1628] via-[#1a2847] to-[#0f1b35]">
                <Hero />
                <div className="m-2 rounded relative min-h-screen flex flex-col justify-center items-center overflow-hidden  font-eczar">
                    <div className=" relative sticky bottom-5 left-0 right-0 w-[1600px] max-h-[500px]  border border-blue-400/30 rounded-lg backdrop-blur-xl shadow-2xl overflow-hidden z-50">
                        <div className="flex justify-between items-center px-4 py-3 border-b border-blue-400/30 bg-gradient-to-br from-purple-400/20 to-teal-300/20">
                            <h3 className="font-grenze text-teal-300 text-lg">User logs preview</h3>
                            <button className="text-white border border-white/30 px-3 py-1 rounded text-sm" onClick={clearLogs}>
                                Clear
                            </button>
                        </div>


                    </div>

                </div>

            </section>



        </>
    )

}
