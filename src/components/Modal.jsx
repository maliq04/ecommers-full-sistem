/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import ReactDOM from "react-dom";

const BackdropOverlay = () => {
  return (
    <div className="fixed top-0 left-0 w-full h-screen z-20 bg-black bg-opacity-75" />
  );
};

const ModalOverlay = ({ children }) => {
  return (
    <div className="fixed top-0 left-0 w-full h-screen flex items-center justify-center z-30">
      <div className="bg-white p-4 rounded-lg shadow-lg text-gray-900 mx-2">
        {children}
      </div>
    </div>
  );
};

const Modal = ({ children }) => {
  const [portalElement, setPortalElement] = useState(null);

  useEffect(() => {
    let el = document.getElementById("modal");
    if (!el) {
      el = document.createElement("div");
      el.id = "modal";
      document.body.appendChild(el);
    }
    setPortalElement(el);
  }, []);

  if (!portalElement) return null;

  return (
    <>
      {ReactDOM.createPortal(<BackdropOverlay />, portalElement)}
      {ReactDOM.createPortal(
        <ModalOverlay>{children}</ModalOverlay>,
        portalElement
      )}
    </>
  );
};

export default Modal;
