const text={
 fr:['Rallume le disque solaire','Restaure le sceau des Andes','Me guider','Pause','Tourner à gauche','Tourner à droite','Touche les signes dans l’ordre indiqué','Réessaie le signe éclairé','Autre parcours','Glisse pour regarder · joystick pour marcher'],
 en:['Relight the sun disc','Restore the Andean seal','Guide me','Pause','Turn left','Turn right','Tap the signs in the order shown','Retry the highlighted sign','Other trail','Drag to look · joystick to walk'],
 es:['Enciende el disco solar','Restaura el sello andino','Guiarme','Pausa','Girar a la izquierda','Girar a la derecha','Toca los signos en el orden indicado','Repite el signo iluminado','Otra ruta','Desliza para mirar · palanca para caminar'],
 de:['Erhelle die Sonnenscheibe','Erneuere das Andensiegel','Führen','Pause','Links drehen','Rechts drehen','Tippe auf die Zeichen in dieser Reihenfolge','Versuche das helle Zeichen erneut','Andere Route','Wischen zum Umsehen · Joystick zum Gehen'],
 ru:['Зажги солнечный диск','Восстанови печать Анд','Веди меня','Пауза','Поворот влево','Поворот вправо','Нажми знаки в указанном порядке','Повтори подсвеченный знак','Другой путь','Смахни для обзора · джойстик для ходьбы'],
 uk:['Запали сонячний диск','Віднови печатку Анд','Веди мене','Пауза','Ліворуч','Праворуч','Натисни знаки у вказаному порядку','Повтори підсвічений знак','Інший шлях','Проведи для огляду · джойстик для ходьби'],
 zh:['点亮太阳圆盘','修复安第斯印章','自动引导','暂停','左转','右转','按显示顺序点击符号','重试高亮符号','另一条路线','滑动观察 · 摇杆行走'],
 ar:['أضئ قرص الشمس','رمّم ختم الأنديز','أرشدني','توقف','استدر يساراً','استدر يميناً','المس الرموز بالترتيب المعروض','حاول الرمز المضيء مجدداً','المسار الآخر','اسحب للنظر · استخدم العصا للمشي']
};
export function mission(lang,andes){
 const words=text[lang]??text.en;
 const [sun,seal,go,pause,left,right,solve,retry,other,hint]=words;
 return {title:andes?seal:sun,go,pause,left,right,solve,retry,other,hint,
  signs:andes?['▲','◆','●']:['●','▲','◆'],
  path:andes?[[0,5],[10,-4],[-8,-15]]:[[0,5],[-10,-5],[9,-14]]};
}
export function enterSign(signs,step,sign){
 return step<signs.length&&signs[step]===sign?step+1:step;
}
