package menu.creattivi;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // finché la pagina non è pronta: lo sfondo dell'app, scuro se il telefono è in tema scuro
        if (getBridge() != null) getBridge().getWebView().setBackgroundColor(getColor(R.color.sfondo_finestra));
    }
}
