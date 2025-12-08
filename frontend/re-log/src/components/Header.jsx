import { useState } from "react";

const Header = ({ onNavigate }) => {
    return (
        <header className="sticky card m-4 flex flex-row justify-between items-center p-4 top-0 ">
            <p className=" text-zinc-500 text-base sm:text-lg">re-log</p>


            <div>

                <div className="flex gap-4  justify-center flex-wrap">
                    <span
                        // onClick={() => handleAction("primary")}
                        className="text-zinc-500 text-base sm:text-lg ext-white border border-white/30  px-3 py-1 rounded text-sm font-serif"
                    >
                        Get Started
                    </span>

                    <button
                           onClick={() => onNavigate('signup')}
                        className=" text-zinc-500 text-base sm:text-lg text-white border border-white/30 px-3 py-1 rounded text-sm font-serif"
                    >
                        Signup
                    </button>
                </div>
            </div>

        </header>
    );
};


export default Header;
