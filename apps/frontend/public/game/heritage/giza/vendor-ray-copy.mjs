const rows={
fr:['Touche ou clique directement un objet du stand.','Garder dans la sélection virtuelle','Sélection virtuelle','Retirer la sélection','Parler à Karim'],
en:['Tap or click an object on the stand itself.','Keep in virtual selection','Virtual selection','Clear selection','Speak to Karim'],
es:['Toca o pulsa un objeto directamente en el puesto.','Guardar en la selección virtual','Selección virtual','Borrar selección','Hablar con Karim'],
de:['Tippe oder klicke direkt auf einen Gegenstand am Stand.','In virtueller Auswahl behalten','Virtuelle Auswahl','Auswahl löschen','Mit Karim sprechen'],
ru:['Нажмите прямо на предмет на прилавке.','Сохранить в виртуальной подборке','Виртуальная подборка','Очистить подборку','Поговорить с Каримом'],
uk:['Натисніть безпосередньо на предмет на ятці.','Зберегти у віртуальній добірці','Віртуальна добірка','Очистити добірку','Поговорити з Карімом'],
zh:['直接点击摊位上的物品。','保留在虚拟收藏中','虚拟收藏','清除收藏','与卡里姆交谈'],
ar:['المس أو انقر مباشرةً على أحد المعروضات في الكشك.','أضف إلى المجموعة الافتراضية','المجموعة الافتراضية','امسح المجموعة','تحدّث مع كريم']
};
export function vendorRayCopy(lang){if(!Object.hasOwn(rows,lang))throw new Error('Unsupported Giza locale');return Object.freeze(Object.fromEntries(['hint','retain','selection','clear','speak'].map((k,i)=>[k,rows[lang][i]])))}
