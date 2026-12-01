import React from "react";
import { legacy_connect as connect } from "react-redux";
import { signIn, signOut } from "../actions";

// Uses Google Identity Services (GIS). The old gapi.auth2 library is
// deprecated and rejects newer OAuth client IDs.
const CLIENT_ID =
  "221765110030-kbc568kvqqka90tdlqtrp3quphatrngt.apps.googleusercontent.com";

class GoogleAuth extends React.Component {
  componentDidMount() {
    this.initTokenClient();
  }

  componentWillUnmount() {
    clearTimeout(this.retryTimer);
  }

  // The GIS script loads async, so wait for window.google to appear.
  initTokenClient = (attempt = 0) => {
    const oauth2 = window.google && window.google.accounts && window.google.accounts.oauth2;
    if (!oauth2) {
      if (attempt < 50) {
        this.retryTimer = setTimeout(() => this.initTokenClient(attempt + 1), 100);
      } else {
        console.error("Google Identity Services script failed to load.");
      }
      return;
    }

    this.tokenClient = oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: "openid email",
      callback: this.onTokenResponse,
    });
    this.props.signOut(); // initial state: not signed in
  };

  onTokenResponse = async (response) => {
    if (response.error) {
      console.error("Google sign-in failed:", response);
      return;
    }
    this.accessToken = response.access_token;
    try {
      const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${this.accessToken}` },
      });
      const profile = await res.json();
      this.props.signIn(profile.sub); // sub = stable Google user ID
    } catch (err) {
      console.error("Failed to fetch Google user info:", err);
    }
  };

  onSignInClick = () => {
    if (!this.tokenClient) {
      console.error("Google auth is not initialized yet.");
      return;
    }
    this.tokenClient.requestAccessToken();
  };

  onSignOutClick = () => {
    if (this.accessToken) {
      window.google.accounts.oauth2.revoke(this.accessToken);
      this.accessToken = null;
    }
    this.props.signOut();
  };

  renderAuthButton() {
    if (this.props.isSignedIn === null) {
      return null;
    } else if (this.props.isSignedIn) {
      return (
        <button onClick={this.onSignOutClick} className="ui red google button">
          <i className="google icon" />
          Sign Out
        </button>
      );
    } else {
      return (
        <button onClick={this.onSignInClick} className="ui red google button">
          <i className="google icon" />
          Sign In with Google
        </button>
      );
    }
  }

  render() {
    return <div>{this.renderAuthButton()}</div>;
  }
}

const mapStateToProps = (state) => {
  return { isSignedIn: state.auth.isSignedIn };
};

export default connect(mapStateToProps, { signIn, signOut })(GoogleAuth);
